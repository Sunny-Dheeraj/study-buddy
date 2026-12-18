// Render the small Markdown subset used in study replies without trusting model HTML.
function inline(value) {
  const code = [];
  let safe = value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  safe = safe.replace(/`([^`]+)`/g, (_, content) => {
    code.push(`<code>${content}</code>`);
    return `\u0000${code.length - 1}\u0000`;
  });
  safe = safe.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.+?)__/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
  return safe.replace(/\u0000(\d+)\u0000/g, (_, index) => code[Number(index)]);
}

export function renderStudyMarkdown(value) {
  const lines = String(value ?? '').replace(/\r\n?/g, '\n').split('\n');
  const output = [];
  let paragraph = [];
  let list = '';
  const closeParagraph = () => {
    if (paragraph.length) output.push(`<p>${paragraph.map(inline).join('<br>')}</p>`);
    paragraph = [];
  };
  const closeList = () => {
    if (list) output.push(`</${list}>`);
    list = '';
  };
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) { closeParagraph(); closeList(); continue; }
    const heading = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (heading) {
      closeParagraph(); closeList();
      output.push(`<h${Math.min(heading[1].length + 2, 5)}>${inline(heading[2])}</h${Math.min(heading[1].length + 2, 5)}>`);
      continue;
    }
    const bullet = /^(?:[-*•]\s+|\d+[.)]\s+)(.+)$/.exec(trimmed);
    if (bullet) {
      closeParagraph();
      const next = /^\d+[.)]\s+/.test(trimmed) ? 'ol' : 'ul';
      if (list !== next) { closeList(); output.push(`<${next}>`); list = next; }
      output.push(`<li>${inline(bullet[1])}</li>`);
      continue;
    }
    closeList(); paragraph.push(trimmed);
  }
  closeParagraph(); closeList();
  return output.join('');
}
