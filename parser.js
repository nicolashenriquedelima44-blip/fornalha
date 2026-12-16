/*
 * Leitor de mensagens: acha endereço, CEP ou coordenadas no texto que o
 * cliente mandou no WhatsApp, e calcula a taxa pelas regras da pizzaria.
 * Funções puras (sem rede), usadas pelo index.html e pelos testes.
 */
(function (raiz) {
  'use strict';

  var RX_RUA = /(^|[^a-z0-9])(rua|r(?=[\s.])|av|avenida|avda|travessa|trav|tv|alameda|al(?=[\s.])|estrada|estr|rodovia|rod|praca|pca|largo|viela|beco|servidao|passagem|ladeira|caminho)(?![a-z])\.?/;
  var RX_BAIRRO = /(^|[^a-z])(bairro|jd|jardim|vl|vila|parque|pq|centro|residencial|conj|conjunto|cond|condominio|loteamento|setor|chacara|nucleo|cohab|cdhu|bloco|apto|ap|apartamento|lote|cep|numero|n[o°º]\.?\s*\d)(?![a-z])/;
  var RX_COMIDA = /(^|[^a-z])(pizzas?|calabresa|mussarela|mucarela|muzzarela|frango|catupiry|portuguesa|marguerita|margherita|queijos?|bacon|borda|refri|refrigerante|coca|guarana|esfihas?|broto|metade|sabores|pix|cartao|credito|debito|dinheiro|troco|quero|queria|gostaria|pedido|pedir|obrigad[oa]|boa noite|boa tarde|bom dia|oi|ola|tudo bem|cardapio|valor|quanto|aceita|maquininha|pagamento|pagar|pago|paga)(?![a-z])/;
  var RX_ROTULO = /(^|[^a-z])(endereco|end\s*[:.]|entreg(a|ar|ue|uem)\s+(na|no|em|pra|para)|moro\s+(na|no|em)|fica\s+(na|no|em)|localizacao)/;
  var RX_REF = /(^|[^a-z])(ref|referencia|prox|proximo|proxima|perto|em frente|ao lado|esquina|atras)(?![a-z])/;
  var RX_FONE = /\(?\b\d{2}\)?\s*9?\d{4}[-\s]?\d{4}\b/;
  var RX_COMP = /\b(ap(?:to|t|artamento)?\.?\s*\d+[a-z]?|bl(?:oco|\.)?\s*[a-z0-9]{1,3}\b|casa\s*\d+[a-z]?|fundos|sala\s*\d+|torre\s*[a-z0-9]+|\d+\s*[ºo°]?\s*andar)/gi;

  // minúsculas sem acento, com o mesmo tamanho do texto original
  function sem(s) {
    return String(s || '').toLowerCase()
      .replace(/[áàâãä]/g, 'a').replace(/[éèêë]/g, 'e').replace(/[íìîï]/g, 'i')
      .replace(/[óòôõö]/g, 'o').replace(/[úùûü]/g, 'u').replace(/ç/g, 'c');
  }

  function coord(t) {
    t = String(t);
    try { t = decodeURIComponent(t); } catch (e) { /* % solto no texto */ }
    var m = t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ||
            t.match(/[?&](?:q|query|destination|daddr|ll|center)=(?:loc:)?(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/i) ||
            t.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/) ||
            t.match(/(?:^|[^\d.])(-?\d{1,2}\.\d{4,})\s*,\s*(-\d{1,3}\.\d{4,})/);
    if (!m) return null;
    var lat = parseFloat(m[1]), lng = parseFloat(m[2]);
    if (lat < -34 || lat > 6 || lng < -75 || lng > -28) return null;   // só Brasil
    return { lat: lat, lng: lng };
  }

  function linkCurto(t) {
    var m = String(t).match(/https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\/\S+/i);
    return m ? m[0] : null;
  }

  function cep(t) {
    var m = String(t).match(/cep\D{0,5}(\d{2})\.?(\d{3})-?(\d{3})(?!\d)/i) ||
            String(t).match(/(?:^|[^\d])(\d{2})\.?(\d{3})-(\d{3})(?!\d)/);
    return m ? m[1] + m[2] + m[3] : null;
  }

  function numeroSolto(t) {
    var m = String(t).match(/(?:\bn[º°o]\.?|\bn[uú]mero|\bnum\.?)\s*:?\s*(\d{1,5}[a-z]?)\b/i);
    return m ? m[1] : '';
  }

  function pontua(l) {
    var n = sem(l), s = 0;
    if (RX_FONE.test(l) && !RX_RUA.test(n)) return -5;
    var temRua = RX_RUA.test(n);
    if (RX_ROTULO.test(n)) s += 6;
    if (temRua) s += 4;
    if (/(^|\D)\d{1,5}[a-z]?(?!\d)/.test(n)) s += 2;
    if (RX_BAIRRO.test(n)) s += 2;
    if (RX_COMIDA.test(n) && !temRua) s -= 4;
    if (/https?:\/\//.test(n)) s -= 4;
    if (l.length > 160) s -= 2;
    return s;
  }

  function limpa(s, refs) {
    var n = sem(s);
    var m = RX_RUA.exec(n);
    if (m) {
      var ini = m.index + m[1].length;
      var antes = n.slice(0, ini);
      if (ini > 0 && (RX_COMIDA.test(antes) || RX_ROTULO.test(antes) || antes.indexOf(':') >= 0)) {
        s = s.slice(ini); n = n.slice(ini);
      }
    } else {
      var r = /^(.*?(endereco|end|localizacao)(\s+(de|da|pra|para)\s+entrega)?\s*(e|eh)?\s*[:\-]\s*)/.exec(n);
      if (r) { s = s.slice(r[1].length); n = n.slice(r[1].length); }
    }

    var sep = /[,;!?]|\.(?=\s|$)|\s[-–—]\s/g, x, cortes = [];
    while ((x = sep.exec(n))) if (x.index > 3) cortes.push(x.index);
    for (var q = 0; q < cortes.length; q++) {
      var trecho = n.slice(cortes[q] + 1, q + 1 < cortes.length ? cortes[q + 1] : n.length);
      if (RX_COMIDA.test(trecho) && !RX_RUA.test(trecho)) { s = s.slice(0, cortes[q]); n = n.slice(0, cortes[q]); break; }
    }
    var mr = RX_RUA.exec(n), cm = RX_COMIDA.exec(n);
    if (mr && cm && cm.index > mr.index + mr[0].length + 4) {
      // corta logo depois do número da casa, se ele vier antes do resto do pedido
      var p = cm.index + cm[1].length, rn = /\d{1,5}[a-z]?\b/g, y, fim = -1;
      rn.lastIndex = mr.index + mr[0].length;
      while ((y = rn.exec(n)) && y.index < p) fim = y.index + y[0].length;
      if (fim > 0) p = fim;
      s = s.slice(0, p); n = n.slice(0, p);
    }

    var rf = RX_REF.exec(n);
    if (rf) {
      var i2 = rf.index + rf[1].length;
      refs.push(s.slice(i2).trim());
      s = s.slice(0, i2);
    }

    var comps = [];
    s = s.replace(RX_COMP, function (y) { comps.push(y.trim()); return ' '; });

    s = s.replace(RX_FONE, ' ')
      .replace(/(^|\s)(tel|telefone|cel|celular|fone|whats|wpp|zap)\.?:?(?=\s|,|$)/gi, ' ')
      .replace(/(^|\s)(s\/n|sem n[uú]mero)(?=[\s,.]|$)/gi, ' ')
      .replace(/\bn[º°o]\.?\s*(?=\d)/gi, ', ')
      .replace(/\bn[uú]mero\s*:?\s*/gi, ', ')
      .replace(/\bbairro\s*:?\s*/gi, ', ')
      .replace(/\bcep\s*:?\s*/gi, ', ')
      .replace(/\s+[-–—|](?=\s)|\s*[;|]\s*/g, ', ')
      .replace(/[\s,]*,[\s,]*/g, ', ')
      .replace(/\s{2,}/g, ' ')
      .replace(/^[\s,.:\-]+|[\s,:\-]+$/g, '')
      .replace(/\.$/, '');
    if (!s) return null;

    // separa rua, número e o resto (bairro)
    var partes = s.split(/\s*,\s*/), rua = partes[0], numero = '', resto = [];
    var mn = rua.match(/^(.*\D)\s(\d{1,5}[a-z]?)(?:\s+(\D.*))?$/i);
    if (mn && RX_RUA.test(sem(mn[1])) && !/^(de|do|da|dos|das)\b/i.test(mn[3] || '')) {
      rua = mn[1].trim(); numero = mn[2];
      if (mn[3]) resto.push(mn[3].trim());
    }
    for (var k = 1; k < partes.length; k++) {
      if (!numero && /^\d{1,5}[a-z]?$/i.test(partes[k])) numero = partes[k];
      else if (!/^\d{5}-?\d{3}$/.test(partes[k])) resto.push(partes[k]);
    }

    return {
      q: s,
      rua: rua,
      numero: numero,
      bairro: resto.join(', '),
      comp: comps.join(' · '),
      ref: refs.map(function (z) { return z.replace(/^ref(er[eê]ncia)?\.?\s*:?\s*/i, '').trim(); })
        .filter(Boolean).join(' · ')
    };
  }

  function extrairEndereco(texto) {
    var linhas = String(texto).split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (!linhas.length) return null;

    var pts = linhas.map(pontua);
    for (var i = 0; i < linhas.length - 1; i++) {
      if (/^(endere[cç]o|end)(\s+(de|da|pra|para)\s+entrega)?\s*[:.\-]?\s*$/i.test(linhas[i])) {
        pts[i] = -9;
        pts[i + 1] += 6;
      }
    }

    var best = -99, bi = -1;
    pts.forEach(function (p, k) { if (p > best) { best = p; bi = k; } });
    if (best < 4) {
      var unica = linhas.length === 1 ? linhas[0] : '';
      if (unica && !RX_COMIDA.test(sem(unica)) && unica.length < 100 && (/\d/.test(unica) || RX_RUA.test(sem(unica)))) bi = 0;
      else return null;
    }

    var partes = [linhas[bi]], refs = [];
    for (var j = bi + 1; j < linhas.length && partes.length < 4; j++) {
      var n = sem(linhas[j]);
      if (RX_REF.test(n) && !RX_RUA.test(n)) { refs.push(linhas[j]); continue; }
      if (pts[j] >= 2 && !RX_COMIDA.test(n) && linhas[j].length < 90) partes.push(linhas[j]);
      else break;
    }
    return limpa(partes.join(', '), refs);
  }

  // Lê a mensagem inteira. Devolve {tipo:'coord'|'link'|'endereco'|'cep', ...} ou null
  function ler(texto) {
    texto = String(texto || '').trim();
    if (!texto) return null;
    var co = coord(texto);
    if (co) return { tipo: 'coord', lat: co.lat, lng: co.lng };
    var lk = linkCurto(texto);
    var semLinks = texto.replace(/https?:\/\/\S+/g, ' ');
    var e = extrairEndereco(semLinks);
    var c = cep(semLinks);
    if (e && RX_RUA.test(sem(e.rua))) { e.tipo = 'endereco'; e.cep = c; return e; }
    if (c) return { tipo: 'cep', cep: c, numero: (e && e.numero) || numeroSolto(semLinks), comp: e ? e.comp : '', ref: e ? e.ref : '' };
    if (lk) return { tipo: 'link', url: lk };
    if (e) { e.tipo = 'endereco'; return e; }
    return null;
  }

  function nomeCidade(cidade) {
    return String(cidade || '').split(/\s+-\s+|,/)[0].trim();
  }

  function taxaPara(km, c) {
    if (c.maxKm > 0 && km > c.maxKm) return { fora: true };
    var v;
    if (c.modo === 'km') {
      v = c.base + Math.max(0, km - c.incluiKm) * c.porKm;
    } else {
      var f = null;
      for (var i = 0; i < c.faixas.length; i++) { if (km <= c.faixas[i].ate) { f = c.faixas[i]; break; } }
      if (!f) return { fora: true };
      v = f.valor;
    }
    if (c.arred > 0) v = Math.ceil(v / c.arred - 1e-9) * c.arred;
    return { valor: Math.round(v * 100) / 100 };
  }

  var Leitor = { ler: ler, extrairEndereco: extrairEndereco, coord: coord, cep: cep, sem: sem, taxaPara: taxaPara, nomeCidade: nomeCidade };
  if (typeof module !== 'undefined' && module.exports) module.exports = Leitor;
  else raiz.Leitor = Leitor;
})(this);
