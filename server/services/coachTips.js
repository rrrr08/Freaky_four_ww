// Prepared answers, used when the AI coach has no key or cannot reply.
const tips = [
  [/injur|pain|hurt|sprain|strain|ache|swollen/i, 'Stop the activity that hurts, and see a doctor or physiotherapist if it is severe, swollen or not better in a few days. Please don’t train through pain on the strength of advice from a website.'],
  [/warm.?up|stretch|cool.?down/i, 'Spend 10 minutes warming up: 3 minutes of easy jogging, then leg swings, walking lunges, hip circles and arm circles, then 3 or 4 short sprints that build in speed. Save long, held stretches for after the session.'],
  [/5k|10k|run|marathon|jog|pace/i, 'Run three times a week with a rest day between. Make two runs easy enough to talk through, starting at 20 minutes, and one a run-walk: 2 minutes running, 1 minute walking, repeated 8 times. Add a few minutes each week rather than running faster.'],
  [/badminton|shuttle/i, 'For a high serve, stand side-on, drop the shuttle in front of your racket foot and swing up through it, finishing over your other shoulder. For doubles, use a short backhand serve that just clears the net. Hit 30 of each at a target before you play.'],
  [/tennis|forehand|backhand/i, 'Work on your serve toss first: it should go up straight and land just inside the baseline in front of you. On groundstrokes, turn your shoulders early, make contact in front of your body and finish high. Rally cross-court for 10 minutes before you play points.'],
  [/basketball|shoot|dribbl|free throw|layup/i, 'Start close to the hoop and make 10 shots before each step back. Keep your elbow under the ball and hold your follow-through. Finish with 5 minutes of dribbling with each hand while looking up, not at the ball.'],
  [/cricket|bat|bowl|wicket/i, 'Batters: keep your head still and practise 30 straight drives from a gentle throw. Bowlers: mark a spot on a good length and aim 4 overs at it, keeping the same run-up each time. Accuracy comes before pace.'],
  [/swim|stroke|freestyle|lane/i, 'In freestyle, look at the bottom of the pool rather than ahead, roll your body to breathe and breathe out underwater. Try 8 lengths with 20 seconds of rest after each, counting strokes, and aim to use fewer.'],
  [/football|soccer|pass|goal|defend|keeper/i, 'Pass against a wall with each foot for 10 minutes, taking one touch to control and one to pass. Then dribble round cones using both feet. In matches, look over your shoulder before the ball arrives so you know your next move.'],
  [/food|eat|diet|protein|drink|water|nutrition/i, 'Eat a normal meal with some carbohydrate 2 to 3 hours before you play, and a banana or similar an hour before if you’re hungry. Drink water through the day, not just at the match. Afterwards, have a meal with protein and carbohydrate.'],
  [/strength|gym|muscle|weight|fit|stamina|endurance/i, 'Two sessions a week is enough to start: squats, press-ups, rows, lunges and planks, 3 sets of 8 to 12, with a day between. Stop each set with a couple of repetitions left, and add a little each week. For stamina, add two easy 30-minute runs or rides.']
];

module.exports = (question) => (tips.find(([topic]) => topic.test(question)) || [])[1] ||
  'I have quick tips on football, basketball, cricket, tennis, badminton, swimming, running, warm-ups, strength and food for sport. Ask me about one of those.';
