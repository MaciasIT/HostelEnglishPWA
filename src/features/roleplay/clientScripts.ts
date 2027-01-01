/**
 * Guiones del cliente para el modo sin IA.
 *
 * Cada situación tiene respuestas a lo que el alumno suele decir (`intents`) y
 * frases que hacen avanzar la conversación cuando no se reconoce nada
 * (`followUps`, en orden). Ninguna se repite dentro de una conversación.
 *
 * `when` son palabras o expresiones completas, en minúsculas y sin signos, tal
 * como las deja `normalizeText` ("I'll" → "ill", "check-in" → "checkin").
 */

import type { PlotTwist } from '@/services/ai';

export interface ClientIntent {
  when: readonly string[];
  reply: string;
}

export interface ClientScript {
  intents: readonly ClientIntent[];
  followUps: readonly string[];
}

/** Clave del guion de una situación inesperada. */
export const twistScriptKey = (twist: PlotTwist): string => `twist:${twist}`;

const on = (when: string, reply: string): ClientIntent => ({ when: when.split('|'), reply });

export const CLIENT_SCRIPTS: Readonly<Record<string, ClientScript>> = {
  /* ── Recepción ─────────────────────────────────────────────────────── */
  checkin: {
    intents: [
      on('confirmation|confirmation number|reference|email|voucher', "I'm afraid I don't have the confirmation with me. I booked by phone last week."),
      on('passport|id|identification|name|surname|document', "Of course. Here's my passport. The name is Alex Taylor."),
      on('available|availability|free room|another room|we have a room|offer you', 'That would be perfect. How much is it for tonight, and is breakfast included?'),
      on('euros|per night|price|rate|included', "That sounds fair. I'll take it. Which floor is the room on?"),
      on('fully booked|no rooms|another hotel', 'Oh no. Could you help me find another hotel nearby, please?'),
    ],
    followUps: [
      "I've had a very long flight. Do you have any room for tonight?",
      "It's just for one night, and I only need a single bed.",
      'I see. What do you need from me to complete the check-in?',
      'Thank you. What time is breakfast?',
    ],
  },
  checkout: {
    intents: [
      on('minibar|drinks|snacks', "The minibar? But I didn't take anything from it. Could you check again?"),
      on('remove|refund|correct|take it off|my mistake|our mistake', 'Thank you for correcting it. What is the new total?'),
      on('card|cash|pay|total', "I'll pay by card, please. Could I have a receipt as well?"),
      on('room number|which room|name', "I was in room 305. The name is Taylor."),
      on('taxi|airport', 'Yes, please. A taxi to the airport, as soon as possible.'),
    ],
    followUps: [
      "It's the charge for eighteen euros, here at the bottom of the bill.",
      "I don't remember ordering that. Could you tell me which day it was?",
      'My taxi is coming in ten minutes. Can we finish this quickly?',
      'All right. Could you send the invoice to my email, please?',
    ],
  },
  overbooking: {
    intents: [
      on('another hotel|alternative|other hotel|sister hotel|nearby', 'How far is that hotel, and is it the same category as this one?'),
      on('taxi|transfer|transport|shuttle', 'And who pays for the transfer?'),
      on('compensation|free|discount|refund|upgrade|complimentary', 'I appreciate that. Could I have it in writing, please?'),
      on('name|booking|reservation|passport', "The name is Weber. I paid for all three nights in advance."),
    ],
    followUps: [
      'But I have the confirmation here! How is this possible?',
      'This is very inconvenient. What are you going to do about it?',
      'And what about the other two nights? Will I have to move again?',
      'Fine. Please confirm all the details before I leave.',
    ],
  },
  tourist_directions: {
    intents: [
      on('map', 'Great, a map is very helpful. Could you mark the hotel on it, please?'),
      on('bus|tram|metro|underground|taxi', 'Where can I buy the ticket, and how often does it run?'),
      on('left|right|straight|straight ahead|opposite', 'So I go that way... Is it easy to find? Are there any signs?'),
      on('minutes|walk|walking|far', "That's not far at all. I think I'll walk."),
    ],
    followUps: [
      'Is it better to walk or to take public transport?',
      'Do you know if the cathedral is open all day?',
      'Could you recommend somewhere nice to have lunch around there?',
      'Lovely. Is there anything else I should see while I am here?',
    ],
  },

  /* ── Restaurante ───────────────────────────────────────────────────── */
  restaurant: {
    intents: [
      on('kitchen|chef|confirm|ingredients', 'Thank you for asking them. Could they also tell you about cross-contamination?'),
      on('fish|salad|meat|chicken|rice|steak|soup', 'That sounds good. What exactly is in it? Is there any sauce or bread with it?'),
      on('dessert|fruit|ice cream', 'And is the dessert made with nuts or flour?'),
      on('serious|severe|how bad', 'The nut allergy is serious. Even a small amount is dangerous for me.'),
    ],
    followUps: [
      'I have to avoid wheat, and every kind of nut. What would you suggest?',
      'Do you have a menu with the allergens marked on it?',
      'Is my food prepared in a separate area?',
      'Thank you for being so careful. I will wait for the answer from the kitchen.',
    ],
  },
  order_taking: {
    intents: [
      on('rare|medium|well done|how would you like', 'Medium, please. And could I have the sauce on the side?'),
      on('drink|water|wine|beer', 'A bottle of sparkling water and two glasses of red wine, please.'),
      on('starter|starters|to start', "We'll share the grilled vegetables to start."),
      on('steak|fish|lamb|chicken|recommend|special', "That sounds delicious. I'll have that. What does it come with?"),
      on('side dish|chips|salad|potatoes', 'A green salad, please. And some bread for the table.'),
    ],
    followUps: [
      "I can't decide between meat and fish. What is the most popular dish?",
      'My wife would like something light. Do you have any suggestions?',
      'Could you repeat the order, please, just to be sure?',
      "That's right. Roughly how long will it take?",
    ],
  },
  wine_recommendation: {
    intents: [
      on('white|white wine|albarino|verdejo|txakoli', 'A white for the sea bass, I agree. Is it dry or a little fruity?'),
      on('red|red wine|rioja|tempranillo', "A red for the lamb, yes. Is it very full-bodied?"),
      on('glass|by the glass|glasses', "By the glass is a good idea. That way we can try both."),
      on('bottle|euros|price', 'And how much is the bottle?'),
      on('dry|fruity|full bodied|fullbodied|light', 'It sounds just right. Which region is it from?'),
    ],
    followUps: [
      'We would prefer something local, if possible.',
      'I usually find oaky wines too heavy. Is there an alternative?',
      'Would you serve it now or with the main course?',
      "Very well, we'll follow your advice. Could we taste it first?",
    ],
  },
  cold_food_complaint: {
    intents: [
      on('replace|new one|fresh|another plate|another one|warm it|heat', 'Yes, please. How long will the new one take?'),
      on('minutes|right away|immediately|straight away', "All right, but my wife has almost finished hers, so please be quick."),
      on('on the house|free|complimentary|dessert|discount', "That's very kind of you. You didn't have to do that."),
      on('something else|something different|menu', "No, I'd still like the pasta. I just want it hot."),
    ],
    followUps: [
      'It must have been waiting in the kitchen for a long time.',
      "We waited almost forty minutes for it, so I'm a little disappointed.",
      'Could you take this plate away, please?',
      'Thank you. I appreciate how you have dealt with this.',
    ],
  },
  split_bill: {
    intents: [
      on('separately|equally|equal|same amount|how would you like to split', 'Three of us will pay the same, but she only had a salad, so she pays for that.'),
      on('card|cash|contactless', "I'll pay in cash, and the other three will pay by card."),
      on('receipt|receipts|ticket', "Yes, a receipt for each of us, please. It's a work lunch."),
      on('total|euros|each', 'Could you show us how much each person has to pay?'),
    ],
    followUps: [
      'Is it possible to divide it, or is that a problem for you?',
      'Wait, did we have two bottles of water or three?',
      'Is the service included in the price?',
      'Perfect. Thank you for your patience with us!',
    ],
  },
  pm03_wine_pairing: {
    intents: [
      on('prefer|preference|do you like|usually drink', 'I usually prefer crisp white wines, but I am happy to try something new.'),
      on('white|sparkling|cava|crisp', 'That sounds right for the first courses. And what about the meat?'),
      on('red|full bodied|fullbodied', 'My wife finds strong reds difficult. Is there a softer one?'),
      on('dessert|sweet|dessert wine', 'A dessert wine, how nice! Is it very sweet?'),
    ],
    followUps: [
      'The first course is oysters and the second is a mushroom soup.',
      'The main course is beef. Would you change the wine for that one?',
      'Are they small glasses? Five wines is a lot!',
      'Wonderful. Could you tell us a little about each wine as you serve it?',
    ],
  },
  pm03_vintage_decanting: {
    intents: [
      on('sediment|deposit', 'I see. So decanting keeps the sediment out of the glass?'),
      on('breathe|air|aerate|oxygen|open up', 'How long does it need to breathe before we can drink it?'),
      on('minutes|half an hour|hour', "That's fine. We can have our starters while we wait."),
      on('not necessary|no need|dont need|young', 'Oh, I thought every good wine had to be decanted. Why not this one?'),
    ],
    followUps: [
      "I've never had a wine decanted before. What exactly do you do?",
      'Does it really change the taste?',
      'Could I taste it before and after, to compare?',
      "All right, let's do as you suggest. Please go ahead.",
    ],
  },
  pm03_tasting_notes: {
    intents: [
      on('tannins|tannic|tannin', 'Tannic? Is that the dry feeling in my mouth?'),
      on('oak|oaky|vanilla|barrel', 'Yes, now I notice it! Does that come from the barrel?'),
      on('finish|long|aftertaste', 'What do you mean by the finish?'),
      on('cherry|berries|plum|fruit|fruity|aroma', "That's it! I couldn't find the word. What else should I look for?"),
    ],
    followUps: [
      'Is this a light wine or a full-bodied one?',
      'How should I taste it to notice more things?',
      'Which dish on your menu goes well with it?',
      'That was very interesting. I will order a bottle.',
    ],
  },

  /* ── Bar ───────────────────────────────────────────────────────────── */
  bar: {
    intents: [
      on('olive|lemon|twist|shaken|stirred', 'Stirred, with an olive, please. And not too much vermouth.'),
      on('gin|vodka|which gin|brand', "Gin, please. I'll leave the brand to you."),
      on('tapas|ham|cheese|tortilla|anchovies|pintxos|croquettes', "They sound great. I'll have two different ones. Which would you choose?"),
      on('allergy|allergies|allergic', 'No allergies, thank you for asking.'),
    ],
    followUps: [
      'What is typical from around here?',
      'Which of those goes best with a martini?',
      'Could I have them at the bar, or should I take a table?',
      'Perfect. Could you put everything on the same bill, please?',
    ],
  },
  terrace_rush: {
    intents: [
      on('minutes|quick|right away|ready', "That's fine, but I have to leave in ten minutes at the latest."),
      on('ham|cheese|tuna|chicken|sandwiches|which sandwich', "Ham and cheese, please. Whatever is fastest."),
      on('take away|takeaway|to go', 'Yes, to take away. Good idea!'),
      on('milk|espresso|black|size|coffee', 'A white coffee, please. Not too hot, so I can drink it quickly.'),
    ],
    followUps: [
      'Is there anything that is ready now?',
      'Can I pay straight away, so we save time?',
      'Is the station far from here on foot?',
      'Great, thank you. You have saved my morning!',
    ],
  },
  tapas_allergens: {
    intents: [
      on('kitchen|chef|confirm|ingredients', 'Yes, please ask. I would rather wait than take a risk.'),
      on('crosscontamination|cross contamination|same oil|fryer|fried', 'So the fried ones could touch shellfish? Then I will avoid them.'),
      on('cheese|milk|butter|cream|lactose|dairy', 'That one has dairy, so it is not for me. What else is there?'),
      on('ham|olives|peppers|tortilla|omelette|potatoes', 'That sounds good. What is it cooked with?'),
    ],
    followUps: [
      'Prawns and mussels are the worst for me. Which tapas contain them?',
      'Do you have a list of allergens I could look at?',
      'Are they all prepared in the same kitchen?',
      "Thank you for explaining it. I'll wait until you have checked.",
    ],
  },
  specialty_coffee: {
    intents: [
      on('oat|oat milk|almond|soya|skimmed', 'Oat milk is perfect. Is there an extra charge for it?'),
      on('size|small|large|medium', 'A large one, please.'),
      on('extra shot|strong|decaf', 'Yes, an extra shot, please. I need it this morning!'),
      on('take away|takeaway|here or', "To have here, please. I'm not in a hurry."),
    ],
    followUps: [
      'What is the difference between your flat white and a latte?',
      'Where are the coffee beans from?',
      'Could I have something sweet with it?',
      "That's everything, thanks. How much is it?",
    ],
  },
  tips_payment: {
    intents: [
      on('optional|not necessary|voluntary|up to you|dont have to', 'Really? At home we always leave twenty per cent. What is normal here?'),
      on('cash|coins|jar', 'I only have a fifty-euro note. Could you give me some change?'),
      on('card|contactless|machine', 'Contactless, please. Can I add the tip to the card payment?'),
      on('receipt', 'Yes, please, I need the receipt.'),
      on('service charge|included', 'So the service is already included. Good to know.'),
    ],
    followUps: [
      'The service was excellent, so I would like to leave something.',
      'Does the tip go to you or to the whole team?',
      'Would five euros be all right?',
      'Then keep the change. Thank you for everything!',
    ],
  },
  pm03_signature_cocktail: {
    intents: [
      on('egg white|egg', 'Egg white? I have never tried that. What does it do to the drink?'),
      on('dry shake|double strain|shake|strain', 'That sounds like a lot of work. Why do you do it that way?'),
      on('gin|rum|vodka|whisky|tequila', 'Nice, I like that. Is it a strong drink?'),
      on('allergy|allergies|allergic|ingredients', 'No allergies. But tell me, is it very sweet?'),
    ],
    followUps: [
      "I'm looking for something I can't get at home.",
      'What do you put on top as a garnish?',
      'Do you have everything you need to make it tonight?',
      "You have convinced me. I'll have one, please!",
    ],
  },
  pm03_premium_spirit: {
    intents: [
      on('whisky|whiskey|bourbon', 'I do enjoy whisky. Do you have a smooth one, not too smoky?'),
      on('gin|rum|brandy|cognac|tequila', 'Interesting. How would you describe the taste?'),
      on('ice|neat|water|mixer', 'Neat, please, with a glass of water on the side.'),
      on('euros|price|glass', "That's fine for a special occasion."),
      on('prefer|do you like|usually', 'I like smooth drinks with a long finish. Nothing too sweet.'),
    ],
    followUps: [
      'We are celebrating a birthday, so I would like something different.',
      'Could you show me the bottle?',
      'What makes it better than the standard one?',
      "Good, I'll trust you. One of those, please.",
    ],
  },
  pm03_classic_twist: {
    intents: [
      on('smoked|smoke|smoky', 'Smoked? How do you do that? Can I watch?'),
      on('bourbon|rye|whisky|rum', 'Good choice. Does it change the flavour very much?'),
      on('muddled|orange|sugar|bitters', 'I like it with plenty of orange. Could you do that?'),
      on('euros|price', "All right, that's a fair price."),
    ],
    followUps: [
      "I don't want it too sweet. Is that possible?",
      'Is it still strong, like the classic one?',
      'How much is it, compared with the normal old fashioned?',
      "Great, let's try it. Surprise me!",
    ],
  },

  /* ── Pisos ─────────────────────────────────────────────────────────── */
  complaint: {
    intents: [
      on('room number|which room|what room', "It's room 204, on the second floor."),
      on('send|bring|immediately|right away|straight away|housekeeping', 'How soon will they be here? I was about to have a shower.'),
      on('minutes|five|ten', "All right, I'll wait in the room, then."),
      on('how many|anything else|do you need', 'Two large towels, please, and some soap and shampoo.'),
    ],
    followUps: [
      'I would expect better from a hotel like this.',
      'Was the room cleaned today? The bin is full too.',
      'Could you make sure this does not happen again tomorrow?',
      'Thank you. I appreciate your help.',
    ],
  },
  iron_crib_request: {
    intents: [
      on('crib|cot|baby', 'The baby is eight months old. Does the crib come with sheets?'),
      on('iron|ironing board', 'And an ironing board too, please. I have a meeting tomorrow.'),
      on('minutes|bring|send|when', 'Could you bring them before seven? The baby goes to sleep early.'),
      on('room number|which room', "We're in room 118."),
    ],
    followUps: [
      'Is there an extra charge for that?',
      'Is the crib safe for a baby who moves a lot?',
      'Could somebody help us to set it up?',
      'Thank you so much. You are very kind.',
    ],
  },
  lost_item: {
    intents: [
      on('describe|colour|color|look like|brand', "It's a white charger with a long cable. I think it's next to the bed."),
      on('found|we have it|have found', "Oh, great! I'm already at the airport. What can we do?"),
      on('send|courier|post|address', 'Yes, please send it. I can give you my address. How much does it cost?'),
      on('name|phone|phone number|email|contact', "It's Emma Clarke. The best way to contact me is by email."),
    ],
    followUps: [
      'Could somebody look in the room, please?',
      'Has the room already been cleaned?',
      'How long do you keep lost items?',
      'Thank you. I will wait for your message, then.',
    ],
  },
  cleaning_schedule: {
    intents: [
      on('sign|do not disturb|door', "Oh, I didn't see the sign. Where can I find it?"),
      on('towels|sheets|fresh towels', "I don't need clean sheets today, but fresh towels would be nice."),
      on('oclock|afternoon|later|pm|what time', 'After two would be perfect. I am going out for lunch.'),
      on('room number|which room', "It's room 312."),
    ],
    followUps: [
      'I worked all night, so I need to sleep this morning.',
      'Until what time can they clean the room?',
      'Could you tell the cleaning team, please?',
      'Great. And could they leave some more coffee in the room?',
    ],
  },
  breakage_report: {
    intents: [
      on('hurt|ok|all right|injured|cut', "No, I'm fine, thank you. But there is glass on the floor."),
      on('charge|pay|cost|free', 'I understand. I would like to pay for it if I have to.'),
      on('clean|sweep|send|housekeeping|someone', 'Thank you. Should I stay out of the room until they come?'),
      on('room number|which room', "I'm in room 220."),
    ],
    followUps: [
      'I was moving my suitcase and I knocked it over.',
      'I feel terrible about it. Is it very expensive?',
      'Do I have to sign anything?',
      "Thank you for being so understanding.",
    ],
  },

  /* ── Mantenimiento ─────────────────────────────────────────────────── */
  maintenance: {
    intents: [
      on('room number|which room', "It's room 407. Please hurry, the carpet is getting wet."),
      on('technician|engineer|someone|send', 'How long will the technician take? The water is near my suitcase.'),
      on('turn off|switch off|unplug', "I've just turned it off, but it's still dripping."),
      on('another room|change rooms|change room|move', 'Yes, I think I would prefer to change rooms.'),
      on('towel|towels|bucket', 'Good idea. I will put a towel under it.'),
    ],
    followUps: [
      'It started about half an hour ago, and it is getting worse.',
      'Is it dangerous? There is a plug very close to the water.',
      'Do I have to be in the room when they come?',
      'Thank you. Please call me when it is fixed.',
    ],
  },
  elevator_breakdown: {
    intents: [
      on('hurt|injured|ok|all right|alone', "I'm not hurt, but I'm on my own and I feel very nervous."),
      on('technician|engineer|minutes|on the way|coming', 'How long will it take? It is very hot in here.'),
      on('button|alarm|press', 'I have pressed the alarm button, but nothing happened.'),
      on('calm|breathe|dont worry|stay with you', "All right, I'll try to stay calm. Please keep talking to me."),
      on('floor|which floor', 'I think it stopped between the third and the fourth floor.'),
    ],
    followUps: [
      'The light is still on, but the doors will not open.',
      'Should I try to open the doors myself?',
      'Could you tell my husband? He is waiting in the lobby.',
      'Thank you. I feel better now that I know help is coming.',
    ],
  },
  bathroom_leak: {
    intents: [
      on('room number|which room', "I'm in room 109."),
      on('turn off|tap|valve|water off', "I can't find the valve. Where is it?"),
      on('plumber|someone|send|technician', 'Thank you. When will the plumber get here?'),
      on('towels|towel', 'I have already used all the towels. Could you send some more?'),
      on('another room|change rooms|change room|move', 'That would be great. Can somebody help me with my luggage?'),
    ],
    followUps: [
      'The water is coming from under the sink, and it is getting worse.',
      'I am worried it will reach the bedroom.',
      'Can I still use the shower?',
      'Thank you for acting so quickly.',
    ],
  },
  power_outage: {
    intents: [
      on('key card|keycard|card|slot', 'Let me see... The card is in the slot, but there is still no light.'),
      on('fuse|electrician|technician|maintenance|someone', 'How long will it take? I have to work tonight.'),
      on('torch|flashlight|candle', 'A torch would help, yes. I can hardly see the door.'),
      on('whole|hotel|other rooms|building|corridor', 'The corridor is lit, so I think it is only my room.'),
      on('room number|which room', "It's room 501."),
    ],
    followUps: [
      'I was drying my hair when everything went off.',
      'Should I unplug anything?',
      'Could I wait in the bar until the power is back on?',
      'All right, thank you. Please let me know when it is fixed.',
    ],
  },
  keycard_lock: {
    intents: [
      on('passport|id|identity|identification|name', 'Sure. My name is Daniel Moore, and here is my driving licence.'),
      on('room number|which room', "It's room 316."),
      on('new key|new card|reprogram|another card', 'Thank you. Will the old card stop working?'),
      on('battery|lock|technician|come with you', 'Could someone come up with me, in case it still does not open?'),
      on('phone|magnet|wallet', 'Yes, I keep it next to my phone. Is that the problem?'),
    ],
    followUps: [
      "I've had a long day and I just want to go to bed.",
      'It was working fine this morning.',
      'Could I have two cards? My wife needs one as well.',
      'Great, I will try it now. Thank you for your help.',
    ],
  },

  /* ── Situaciones inesperadas ───────────────────────────────────────── */
  [twistScriptKey('sudden_allergy')]: {
    intents: [
      on('what are you allergic|allergic to|which allergy', "It's nuts. My mouth feels a little itchy, but I can breathe normally."),
      on('kitchen|chef|check|ingredients|label', 'Yes, please check. I will not touch anything until you know.'),
      on('doctor|ambulance|112', 'I feel fine for now, but thank you. I will tell you if that changes.'),
      on('alternative|instead|another|something else', 'That would be better. What is in that one?'),
    ],
    followUps: [
      "I didn't know I had this problem until last month.",
      'Do you have a list of the ingredients?',
      'Could it have touched anything with nuts?',
      'Thank you for taking this seriously.',
    ],
  },
  [twistScriptKey('cold_plate')]: {
    intents: [
      on('replace|new one|fresh|another|warm it|warm up|heat', 'A new one, please. How long will it take?'),
      on('minutes|right away|immediately|straight away', "That's fine, but please hurry. I'm very hungry."),
      on('on the house|free|complimentary|discount|dessert', "That's a nice gesture. Thank you."),
      on('something else|something different|menu', 'No, I would like the same dish, but hot.'),
    ],
    followUps: [
      'It looks delicious, but it is completely cold inside.',
      'The rest of the table already has their food.',
      'Could you take this plate away, please?',
      'Thank you for solving it so politely.',
    ],
  },
  [twistScriptKey('bill_error')]: {
    intents: [
      on('which|what charge|show me|which charge', "This one, the bottle of wine. We only drank water."),
      on('remove|correct|refund|take it off|my mistake|our mistake', 'Thank you. Could I see the new bill, please?'),
      on('card|cash|pay', "By card, please, once the bill is right."),
      on('receipt|invoice', 'Yes, a receipt would be great.'),
    ],
    followUps: [
      'Maybe it belongs to someone else?',
      'It is not a big problem, but I would like to pay only for what I had.',
      'How did this happen?',
      'Perfect, that looks right now. Thank you.',
    ],
  },
  [twistScriptKey('noisy_room')]: {
    intents: [
      on('another room|change|move|different room|quiet room|quieter', 'Yes, I would like to move. Is it on a higher floor?'),
      on('room number|which room', "I'm in room 102, next to the lift."),
      on('speak to|talk to|call them|neighbours|guests', 'Thank you. And what happens if the noise does not stop?'),
      on('minutes|right away|immediately|tonight', 'Good. I have to get up at six tomorrow.'),
      on('earplugs|ear plugs', 'Earplugs might help, but I would prefer a quiet room.'),
    ],
    followUps: [
      'The noise comes from the street, and there is loud music too.',
      'I have been awake for two hours already.',
      'Can somebody help me with my bags?',
      'Thank you. I hope I can finally get some rest.',
    ],
  },
};
