'use strict';

const $ = id => document.getElementById(id);
const groupSize = 8, chapterSize = 10;
const groups = Array.from({length: Math.ceil(WORD_PAIRS.length / groupSize)}, (_, i) =>
  WORD_PAIRS.slice(i * groupSize, (i + 1) * groupSize));
const chapters = Math.ceil(groups.length / chapterSize);
const progressKey = 'synonym-practice.core-20261212.passed';
const input = $('answer');
let passed = 0, round = null, chapter = 0;
let composing = false, compositionEnd = -Infinity;

function readPassed() {
  try {
    const value = Number(localStorage.getItem(progressKey));
    return Number.isInteger(value) && value >= 0 && value <= groups.length ? value : 0;
  } catch {
    $('save-note').textContent = '当前浏览器无法保存进度。';
    return 0;
  }
}
function savePassed(count) {
  passed = Math.max(count, passed, readPassed());
  try { localStorage.setItem(progressKey, String(passed)); }
  catch { $('save-note').textContent = '当前浏览器无法保存进度。'; }
  updateCount();
}
function updateCount() {
  $('count').textContent = passed + ' / ' + groups.length + ' 组已通过';
}
const num = n => String(n).padStart(2, '0');
function shuffled(size, previous = []) {
  const order = Array.from({length:size}, (_, i) => i);
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (size > 1 && order.every((id, i) => id === previous[i])) order.push(order.shift());
  return order;
}
function showDirectory() {
  round = null;
  $('home').hidden = false;
  $('practice').hidden = true;
  document.body.classList.remove('practising');
  updateCount();
  $('total').textContent = WORD_PAIRS.length + ' 对词 · ' + chapters + ' 大组';
  const next = passed === groups.length ? 0 : passed;
  $('resume-title').textContent = '第 ' + num(next + 1) + ' 小组';
  $('resume-meta').textContent = groups[next].length + ' 题 · 全对过关';
  $('start').textContent = passed === groups.length ? '复习词对 →' : passed ? '继续练习 →' : '开始练习 →';
  $('total-progress').style.width = (passed / groups.length * 100) + '%';
  $('chapter').value = String(chapter);
  drawCards();
  window.scrollTo(0,0);
}
function drawCards() {
  const cards = [];
  for (let i = chapter * chapterSize; i < Math.min((chapter + 1) * chapterSize, groups.length); i++) {
    const button = document.createElement('button');
    button.disabled = i > passed;
    button.className = 'card' + (i === passed ? ' current' : '');
    const title = document.createElement('strong'), state = document.createElement('small');
    title.textContent = '第 ' + num(i + 1) + ' 小组';
    state.textContent = groups[i].length + ' 对 · ' + (i < passed ? '已通过' : i === passed ? '可练习' : '待解锁');
    button.append(title, state);
    button.onclick = () => startGroup(i);
    cards.push(button);
  }
  $('cards').replaceChildren(...cards);
}

// Normalize reusable pieces of a meaning. Keeping the full phrase preserves scope and negation.
const equivalentWording = [
  [/全世界|全球/gu, '世界'], [/世界(?:范围(?:之内|内)?|之中|上)/gu, '世界'],
  [/位列|名列|位居|排行(?:榜)?|排在/gu, '排名'],
  [/榜首|首位|头名|头号|之首/gu, '第一'], [/第1(?=名|位|$)/gu, '第一'],
  [/^(?:在|居)?(?:排名)?世界(?:的)?(?:排名|排|居)?(?:为|在)?第一(?:名|位)?$/u, '世界第一'],
  [/以前|先前|此前/gu, '之前'], [/^在(?:这|此)(?:之)?前$/u, '之前'],
  [/或许|也许/gu, '可能'], [/由于|因为/gu, '因为'], [/可能是因为/gu, '可能因为'],
  [/不被准许|不获准许|未获准许|不被许可|不允许|不被允许/gu, '不准'],
  [/没有办法|没办法|没法/gu, '无法'], [/用不着|用不到|没有必要/gu, '不需要'],
  [/经常性地|频繁地|常常|时常/gu, '经常'], [/遇见|碰到|碰见/gu, '遇到'],
  [/快速|飞快/gu, '迅速'], [/渐渐|逐步/gu, '逐渐'],
  [/重要程度|重要的程度/gu, '重要性'], [/一样|相同|相等/gu, '同样'],
  [/重要性(?:是)?同样|同等重要/gu, '同样重要'],
  [/危险性|风险性/gu, '风险'], [/可能存在的|潜在的/gu, '潜在'],
  [/升高|上升|上涨/gu, '上升'], [/增多|变多/gu, '增加'],
  [/很快地发展|发展(?:得)?(?:很快|迅速)|迅猛发展/gu, '迅速发展'],
  [/需求量/gu, '需求'], [/需求(?:迅速|急速)(?:上升|增长|增加)/gu, '需求激增'],
  [/办法|途径/gu, '方法'], [/常见的看法|普遍的观点|普遍的看法/gu, '普遍看法'],
  [/种类|类别/gu, '类型'], [/先天具有|生来就有/gu, '与生俱来'],
  [/心情/gu, '情绪'], [/变糟糕|变糟|变坏/gu, '变差'], [/情绪恶化/gu, '情绪变差'],
  [/某件事情|某件事|某事物|某种东西/gu, '某事'],
  [/做出调整|作出调整|进行调整|作调整/gu, '调整'],
  [/四十|40/gu, '40'], [/数十年/gu, '几十年'],
  [/(迅速|精确|准确|确切|短暂|妥善|经常|逐渐)地/gu, '$1']
];
function normalizeMeaning(text) {
  let result = text.normalize('NFKC').toLowerCase().trim()
    .replace(/[\p{P}\p{Z}\s]/gu, '')
    .replace(/^(?:(?:这两个(?:词语|表达|词)|这个词|两者)(?:的)?(?:都)?)?(?:中文意思是|意思就是|意思是|意思为|释义为|指的是|也就是|就是指|是指|就是|是)/u, '')
    .replace(/(?:的意思|这个意思)$/u, '');
  if (result.length > 2 && !result.endsWith('目的')) result = result.replace(/的$/u, '');
  for (const [pattern, replacement] of equivalentWording) result = result.replace(pattern, replacement);
  return result;
}
function isCorrect(draft, entry) {
  const accepted = new Set(entry.slice(2).map(normalizeMeaning));
  if (accepted.has(normalizeMeaning(draft))) return true;
  const candidates = draft.split(/(?:或者|或(?!许)|[、；;，,／/])/u).map(s => s.trim()).filter(Boolean);
  return candidates.length > 1 && candidates.every(s => accepted.has(normalizeMeaning(s)));
}
// Highlight the missing/replaced parts of the reference using the common subsequence.
function referenceText(draft, expected, correct) {
  const target = $('reference');
  target.replaceChildren();
  if (correct) { target.textContent = expected; return; }
  const a = [...draft], b = [...expected];
  const common = Array.from({length:a.length + 1}, () => new Uint16Array(b.length + 1));
  for (let i=1; i<=a.length; i++) for (let j=1; j<=b.length; j++)
    common[i][j] = a[i-1] === b[j-1] ? common[i-1][j-1]+1 : Math.max(common[i-1][j],common[i][j-1]);
  const matched = new Set();
  let i=a.length, j=b.length;
  while (i && j) {
    if (a[i-1] === b[j-1]) { matched.add(--j); i--; }
    else if (common[i-1][j] >= common[i][j-1]) i--;
    else j--;
  }
  b.forEach((char, index) => {
    const span = document.createElement('span');
    if (!matched.has(index) && /[\p{L}\p{N}]/u.test(char)) span.className = 'err';
    span.textContent = char;
    target.append(span);
  });
}
function startGroup(index, previous=[]) {
  if (!groups[index] || index > passed) return;
  round = {index, order:shuffled(groups[index].length, previous), pos:0, failed:false, submitted:null};
  chapter = Math.floor(index / chapterSize);
  $('practice').hidden = false;
  $('home').hidden = true;
  document.body.classList.add('practising');
  showWord();
}
function entry() { return groups[round.index][round.order[round.pos]]; }
function showWord() {
  const [first,second] = entry();
  $('word-a').textContent = first;
  $('word-b').textContent = second;
  $('group-label').textContent = '第 ' + (chapter+1) + ' 大组 / 第 ' + num(round.index+1) + ' 小组';
  $('position').textContent = '第 ' + (round.pos+1) + ' / ' + round.order.length + ' 题';
  $('dots').replaceChildren(...round.order.map((_,i) => {
    const mark = document.createElement('i'); mark.className = i === round.pos ? 'active' : i < round.pos ? 'seen' : ''; return mark;
  }));
  round.submitted = null;
  input.value = '';
  input.classList.remove('wrong');
  input.removeAttribute('aria-invalid');
  $('feedback').hidden = true;
  $('hint').textContent = '';
  $('submit').textContent = '提交答案 ↵';
  composing = false;
  compositionEnd = -Infinity;
  input.focus({preventScroll:true});
}
function act() {
  if (!round || composing || performance.now()-compositionEnd < 65) return;
  const last = round.pos === round.order.length - 1;
  if (round.submitted !== null) {
    if (!last) {
      round.pos++; showWord(); return;
    }
    const {index,failed,order} = round;
    if (failed) { startGroup(index, order); return; }
    if (index === passed) savePassed(index+1);
    if (index+1 < groups.length) startGroup(index+1);
    else { showDirectory(); $('start').focus(); }
    return;
  }
  const draft = input.value.trim();
  if (!draft || !/\p{Script=Han}/u.test(draft)) {
    $('hint').textContent = '请先输入中文释义。'; input.focus(); return;
  }
  const current = entry(), ok = isCorrect(draft,current);
  round.submitted = draft; round.failed ||= !ok;
  input.value = draft; input.classList.toggle('wrong',!ok);
  input.setAttribute('aria-invalid',String(!ok));
  $('result-text').textContent = ok ? '答对 · 参考释义' : '答错 · 正确释义';
  referenceText(draft,current[2],ok);
  $('feedback').hidden = false;
  let next = '下一题';
  if (last) next = round.failed ? '重练本组' : round.index+1 < groups.length ? '进入下一组' : '完成练习';
  $('hint').textContent = '';
  $('submit').textContent = next + ' ↵';
}
// Leave the system keyboard open for the second Return. Selecting an IME candidate must not submit the exercise.
input.addEventListener('compositionstart', () => { composing=true; });
input.addEventListener('compositionend', () => {
  composing=false; compositionEnd=performance.now();
  if (round?.submitted != null) input.value=round.submitted;
});
input.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.isComposing || composing || event.keyCode === 229) return;
  event.preventDefault();
  if (!event.repeat) act();
});
input.addEventListener('beforeinput', event => {
  if (event.isComposing || composing) return;
  if (event.inputType === 'insertLineBreak' || event.inputType === 'insertParagraph') { event.preventDefault(); act(); }
  else if (round?.submitted != null) event.preventDefault();
});
input.addEventListener('input', () => {
  if (!composing && round?.submitted != null) input.value=round.submitted;
});
$('answer-form').onsubmit = e => { e.preventDefault(); act(); };
$('chapter').replaceChildren(...Array.from({length:chapters},(_,i)=>new Option('第 '+(i+1)+' 大组',String(i))));
$('chapter').onchange = e => { chapter=Number(e.target.value); drawCards(); };
$('brand').onclick = e => { e.preventDefault(); showDirectory(); };
$('back').onclick = showDirectory;
$('start').onclick = () => startGroup(passed === groups.length ? 0 : passed);
window.addEventListener('storage',event => {
  if (event.key !== progressKey) return;
  passed=Math.max(passed,readPassed()); updateCount(); if (!round) showDirectory();
});
passed = readPassed(); chapter = Math.min(chapters-1,Math.floor(passed/chapterSize));
showDirectory();
