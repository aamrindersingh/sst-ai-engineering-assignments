export const universityInformation = [
  { topic: 'attendance', information: 'Students must maintain a minimum attendance of 75%.' },
  { topic: 'examination', information: 'End-term examinations begin on December 15.' },
  { topic: 'fees', information: 'The semester fee payment deadline is December 5.' },
  { topic: 'library', information: 'The library is open from 8 AM to 10 PM.' },
  { topic: 'assignments', information: 'Late submissions carry a penalty of 10% per day.' },
  { topic: 'scholarship', information: 'Students with a CGPA above 9 are eligible to apply for a merit scholarship.' },
];

export function lookupTopic(topic, records = universityInformation) {
  const wanted = topic.trim().toLowerCase();
  const exact = records.find((r) => r.topic === wanted);
  const loose = records.find((r) => wanted.includes(r.topic) || r.topic.includes(wanted));
  const match = exact ?? loose;
  if (!match) {
    return { found: false, message: `No information is stored for "${topic}".` };
  }
  return { found: true, topic: match.topic, information: match.information };
}
