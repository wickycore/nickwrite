import {findTopic} from './service-catalog.mjs';
const starters=[
 ['Draft feedback','Could you review my essay introduction and help me make the main argument clearer?'],
 ['Tutoring','I’m studying statistics. Could you show me when to use the median instead of the mean?'],
 ['Research','I’m researching study habits. How do I choose between interviews and a survey?']
];
export function inquiryExamples(topic){
 const item=findTopic(topic);
 if(!item||item.id==='custom-support')return starters;
 return [
  ['Explain a concept','I’m looking for help with '+item.title+'. Could you explain the key ideas using a worked example?'],
  ['Review my approach','For '+item.title+', could you give me feedback on my approach and suggest what to improve first?']
 ];
}
