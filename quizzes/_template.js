// Quiz format. Copy into quizzes/chNN.js, change 'template' to the chapter id (e.g. 'ch05'); ref must be an existing section id on that chapter page.
//   q       the question
//   choices 2 to 5 answer strings
//   answer  0-based index of the correct choice
//   why     one-line explanation, shown after answering
//   ref     optional section id on the page, adds a "Review" link
// Avoid positional choices ("All of the above", "Both A and B", "None of these"): Shuffle & retry reorders choices.
// Mixed quiz on an extra page: <div class="quiz" data-quiz="ch01 ch02"></div>
// and load quiz.js plus each listed quizzes/chNN.js. The engine pools those ids.
Quiz.add('template', [
  { q: 'Which of these is a sample question?', choices: ['This one', 'None of them'], answer: 0, why: 'It is the example.' },
  { q: 'How many choices may a question have?', choices: ['1', '2 to 5', '6 to 8', 'Any number'], answer: 1, why: 'The engine accepts 2 to 5.', ref: 'quiz' }
]);
