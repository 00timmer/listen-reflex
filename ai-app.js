// Listen Reflex 的 AI 听力助手：生成练习句，点 🔊 用浏览器朗读，点 ＋ 加进 My Words（共用组件见 ai.js）
(function () {
  var W = function () { return window.AIWidget; };
  function say(t) { try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = 1.05; speechSynthesis.speak(u); } catch (e) {} }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-lr-say],[data-lr-add]');
    if (!b) return;
    if (b.hasAttribute('data-lr-say')) say(b.getAttribute('data-lr-say'));
    else { try { addWord(b.getAttribute('data-lr-add'), 'AI 练习句'); b.textContent = '✓'; b.disabled = true; } catch (err) {} }
  });
  function myWords() { try { return JSON.parse(localStorage.getItem('lr_words') || '[]').slice(0, 30).map(function (w) { return w.text; }); } catch (e) { return []; } }
  function sentences(topic) {
    var q = 'Write 8 natural, fast, everyday American English lines about: ' + topic + '. Use real reductions (gonna, wanna, whaddaya, lemme). ' +
      'Output ONLY lines in this exact format, one per line: English sentence || 中文意思';
    return W().ask('chat', q, myWords().length ? 'Words I often miss: ' + myWords().join(', ') : '').then(function (a) {
      var rows = a.split('\n').map(function (l) { return l.replace(/^\s*[-*•\d.)]+\s*/, '').trim(); }).filter(function (l) { return l.indexOf('||') > 0; });
      if (!rows.length) return W().md(a);
      return rows.map(function (l) {
        var p = l.split('||'), en = p[0].trim().replace(/^["“]+|["”]+$/g, ''), zh = (p[1] || '').trim(), e = W().esc(en);
        return '<div style="margin:4px 0"><button data-lr-say="' + e + '" style="border:0;background:none;cursor:pointer">🔊</button> <b>' + e + '</b>' +
          ' <button data-lr-add="' + e + '" title="加进 My Words" style="border:1px solid #ccc;background:none;border-radius:6px;cursor:pointer;padding:0 6px">＋</button><br><span style="color:#888;font-size:13px">' + W().esc(zh) + '</span></div>';
      }).join('') + '<div style="color:#999;font-size:12px;margin-top:6px">先点 🔊 只听不看，再看文字核对。</div>';
    });
  }
  window.AI_APP = {
    app: 'listenreflex', title: '听力练习助手', bottom: 76,
    placeholder: '输入一个场景，比如：看医生、打电话给客服',
    chips: [
      { label: '日常对话 8 句', q: '#日常对话 small talk' },
      { label: '餐厅点餐', q: '#餐厅点餐 ordering at a restaurant' },
      { label: '缩读专练', q: '#缩读 reduced fast speech' },
      { label: '解释我的难词', q: '解释我 My Words 里的这些词组在口语里怎么连读、什么意思，各给一个例句。' }
    ],
    context: function () { var w = myWords(); return w.length ? 'My Words：' + w.join('；') : ''; },
    handle: function (q) {
      if (/解释|为什么|怎么|\?|？/.test(q) && q.charAt(0) !== '#') return null;
      return sentences(q.replace(/^#/, ''));
    }
  };
})();
