// Question bank + the chapter-page quiz card. Format: quizzes/_template.js. The quiz itself runs on quiz.html (assets/quiz-app.js).
(function () {
  function validate(q) {
    if (!q || typeof q !== 'object') return 'not an object';
    if (typeof q.q !== 'string' || !q.q) return 'missing q';
    if (!Array.isArray(q.choices) || q.choices.length < 2 || q.choices.length > 5) return 'choices must be an array of 2-5';
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) return 'answer ' + q.answer + ' out of range (' + q.choices.length + ' choices)';
    if (typeof q.why !== 'string' || !q.why) return 'missing why';
    if ('hard' in q && typeof q.hard !== 'boolean') return 'hard must be true or false';
    return null;
  }
  if (typeof module !== 'undefined') module.exports = { validate: validate };
  if (typeof document === 'undefined') return;

  var bank = {};
  function add(id, list) {
    bank[id] = (bank[id] || []).concat(list.filter(function (q, i) {
      var err = validate(q);
      if (err) console.error('quiz ' + id + ' #' + (i + 1) + ': ' + err);
      return !err;
    }));
  }

  // progress saved by quiz.html, so the card can say how far you got
  function progress(id) {
    var st = {};
    try { st = JSON.parse(localStorage.getItem('bf-quiz-full-v2')) || {}; } catch (e) {}
    var a = st.answers || {}, done = 0, right = 0;
    (bank[id] || []).forEach(function (q, i) {
      var k = a[id + '-' + (i + 1)];
      if (k) { done++; if (k === 'ABCDE'[q.answer]) right++; }
    });
    return { done: done, right: right };
  }

  function card(mount) {
    var id = mount.getAttribute('data-quiz'), n = (bank[id] || []).length;
    if (!n) { mount.textContent = 'No practice questions for this chapter yet.'; return; }
    var p = progress(id), num = +id.slice(2);
    mount.innerHTML = '<p class="quiz-card-line"><b>' + n + '</b> practice questions' +
      (p.done ? ' · ' + p.done + ' answered, ' + p.right + ' correct' : '') + '</p>' +
      '<a class="quiz-start" href="../quiz.html#' + id + '">' + (p.done && p.done < n ? 'Continue' : p.done ? 'Review' : 'Start') + ' the Chapter ' + num + ' quiz</a>';
  }

  window.Quiz = { add: add, validate: validate, bank: bank };
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.quiz[data-quiz]').forEach(card);
  });
})();
