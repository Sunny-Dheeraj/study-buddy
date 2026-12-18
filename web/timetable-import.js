const dayNumbers = { sun:0, mon:1, tue:2, wed:3, thu:4, fri:5, sat:6 };

function parseClock(value) {
  const match = String(value).trim().toLowerCase().match(/^(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?$/);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  if (match[3]) {
    if (hour < 1 || hour > 12) return null;
    hour = hour % 12 + (match[3] === 'pm' ? 12 : 0);
  }
  if (hour > 23) return null;
  return `${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`;
}

export function parseTimetable(text) {
  const lines = String(text).split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!lines.length) throw new Error('Add at least one class line.');
  if (lines.length > 100) throw new Error('Import up to 100 lines at a time.');
  return lines.flatMap((line,index) => {
    const parts = line.split(',').map(part => part.trim());
    if (parts.length < 4 || parts.length > 6) throw new Error(`Line ${index+1}: use Days, Start, End, Subject, Room, Instructor. The last two are optional.`);
    const [days,startText,endText,subject,room='',teacher=''] = parts;
    const dayList = days.split(/[\/;+&]/).map(part => dayNumbers[part.trim().slice(0,3).toLowerCase()]);
    if (!dayList.length || dayList.some(day => day === undefined)) throw new Error(`Line ${index+1}: use day names such as Mon, Tue, or Mon/Wed/Fri.`);
    const start = parseClock(startText), end = parseClock(endText);
    if (!start || !end || end <= start) throw new Error(`Line ${index+1}: enter valid start and end times, with the end after the start (for example 09:00, 10:00).`);
    if (!subject || subject.length > 80) throw new Error(`Line ${index+1}: enter a subject name up to 80 characters.`);
    if (room.length > 45 || teacher.length > 60) throw new Error(`Line ${index+1}: the room or instructor name is too long.`);
    return [...new Set(dayList)].map(day => ({day,start,end,subject,room,teacher}));
  });
}
