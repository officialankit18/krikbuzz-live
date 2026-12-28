export function classifyQuestion(question){
 const q=question.toLowerCase().trim().replace(/[?.!]+$/,'').replace(/\s+/g,' ');
 if(/^(hi|hello|hey|help|what can you do)$/.test(q))return 'help';
 if(/^(score|current score|live score|what is (the )?(current |live )?score|what's (the )?(current |live )?score|score kya hai|kitna score hai)$/.test(q))return 'score';
 if(/^(top scorer|who is (the )?top scorer|who's (the )?top scorer|top scorer kaun hai|sabse zyada run kisne banaye)$/.test(q))return 'top';
 if(/^(run rate|current run rate|what is (the )?(current )?run rate|run rate kya hai)$/.test(q))return 'rate';
 if(/^(target|what is (the )?target|target kya hai|kitna target hai)$/.test(q))return 'target';
 if(/^(wickets|how many wickets (have fallen|are down)|wickets kitne (gire|hai|hain))$/.test(q))return 'wickets';
 if(/^(overs|how many overs (have been bowled|are complete)|overs kitne (hue|hai|hain))$/.test(q))return 'overs';
 if(/^(who is batting|which team is batting|batting kaun kar raha hai)$/.test(q))return 'batting';
 if(/^(last ball|latest ball|what happened (on|in) the (last|latest) ball|pichli ball par kya hua)$/.test(q))return 'last';
 return 'unknown';
}
