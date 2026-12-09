// The built-in sample chat: a made-up group planning a trip. Used by
// "Try a sample chat" so the app can be shown without a real export.
// All people and media are fictional (media: scripts/make-sample-media.mjs).
//
// Written in Android's export format ("DD/MM/YYYY, HH:MM - Name: text") and
// covering what the viewer has to handle: several senders, a day > 12 (so
// the date order is detectable), *bold*, links, multi-line messages, emoji,
// captions under media, every media type, "<Media omitted>" and a deleted
// message. Pure data, no imports, so tests can load it.

export const SAMPLE_CHAT_FILENAME = 'WhatsApp Chat with Goa Trip.txt';

export const SAMPLE_MEDIA_NAMES = [
  'IMG-20241206-WA0001.jpg',
  'IMG-20241206-WA0002.jpg',
  'VID-20241207-WA0003.mp4',
  'IMG-20241207-WA0004.jpg',
  'AUD-20241207-WA0005.m4a',
  'IMG-20241208-WA0006.jpg',
  'Goa itinerary.pdf',
];

export const SAMPLE_CHAT_TEXT = `28/11/2024, 19:02 - Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them.
28/11/2024, 19:02 - Priya created group "Goa Trip"
28/11/2024, 19:03 - Priya: Okay it's happening!! Goa, 6th to 9th Dec 🌴
28/11/2024, 19:03 - Rahul: Finally 🙌
28/11/2024, 19:04 - Meera: I'm in. Who's booking the stay?
28/11/2024, 19:05 - Alex: I can do it. Something near Baga?
28/11/2024, 19:06 - Priya: Yes please, *walking distance to the beach* is the only rule
28/11/2024, 19:08 - Rahul: And a pool. Non negotiable 😎
28/11/2024, 21:40 - Alex: Found one, 4 rooms, pool, 5 min from Baga
28/11/2024, 21:40 - Alex: https://en.wikipedia.org/wiki/Baga_Beach
28/11/2024, 21:41 - Meera: Looks great, book it!
28/11/2024, 21:43 - Alex: Booked ✅
02/12/2024, 10:15 - Priya: Flights: we all land around 11:30 on Friday
02/12/2024, 10:16 - Priya: I'll make an itinerary so we don't spend 3 days deciding where to eat
02/12/2024, 10:17 - Rahul: That's exactly what we'd do though
02/12/2024, 18:20 - Priya: Goa itinerary.pdf (file attached)
Goa itinerary.pdf
02/12/2024, 18:20 - Priya: Have a look, change whatever
02/12/2024, 18:31 - Meera: Dudhsagar on Saturday? Isn't that a long drive?
02/12/2024, 18:33 - Priya: About 2.5 hours each way. Worth it, trust me
02/12/2024, 18:34 - Alex: Fine by me
02/12/2024, 18:35 - Rahul: <Media omitted>
02/12/2024, 18:35 - Rahul: ^ my face at 6am on a Saturday
06/12/2024, 11:42 - Meera: Landed!! It's so warm 🥵
06/12/2024, 11:50 - Alex: Same, waiting for bags
06/12/2024, 12:05 - Rahul: Taxi is booked, meet at exit gate 2
06/12/2024, 13:10 - Priya: IMG-20241206-WA0001.jpg (file attached)
First stop. Not moving from here today
06/12/2024, 13:11 - Meera: 😍😍
06/12/2024, 13:15 - Alex: Getting coconut water, anyone?
06/12/2024, 13:15 - Rahul: 2 please
06/12/2024, 13:15 - Meera: 1
06/12/2024, 17:58 - Rahul: IMG-20241206-WA0002.jpg (file attached)
06/12/2024, 17:58 - Rahul: Chapora fort was the right call
06/12/2024, 18:02 - Priya: Told you!
06/12/2024, 20:30 - Alex: Dinner at Britto's, table for 4 at 9
06/12/2024, 20:31 - Meera: *Perfect*
07/12/2024, 06:05 - Priya: Wake up wake up, cab in 25 min
07/12/2024, 06:06 - Rahul: no
07/12/2024, 06:06 - Rahul: This message was deleted
07/12/2024, 06:07 - Alex: Coming 🥱
07/12/2024, 09:40 - Meera: VID-20241207-WA0003.mp4 (file attached)
Boat ride to the falls!
07/12/2024, 09:41 - Alex: The water is so clear
07/12/2024, 11:15 - Priya: IMG-20241207-WA0004.jpg (file attached)
Okay this was worth waking up for
07/12/2024, 11:16 - Rahul: Fine. You were right. Again.
07/12/2024, 11:20 - Meera: More about it: https://en.wikipedia.org/wiki/Dudhsagar_Falls
07/12/2024, 15:02 - Rahul: AUD-20241207-WA0005.m4a (file attached)
07/12/2024, 15:03 - Meera: Rahul did you just send a voice note of the waterfall
07/12/2024, 15:03 - Rahul: It's ambience
07/12/2024, 21:10 - Alex: Today's plan for tomorrow:
1. Old Goa churches in the morning
2. Lunch somewhere with fish thali
3. Beach till sunset
07/12/2024, 21:12 - Priya: Love it
08/12/2024, 10:30 - Meera: Basilica of Bom Jesus is stunning
08/12/2024, 10:31 - Meera: https://en.wikipedia.org/wiki/Basilica_of_Bom_Jesus
08/12/2024, 13:45 - Alex: IMG-20241208-WA0006.jpg (file attached)
Best lunch of the trip
08/12/2024, 13:46 - Rahul: How is it only 250 rupees
08/12/2024, 13:46 - Priya: Goa magic ✨
08/12/2024, 18:20 - Meera: Last sunset 😢
08/12/2024, 18:22 - Alex: Already planning the next one
08/12/2024, 18:23 - Rahul: Same group, same rules: beach + pool
09/12/2024, 11:05 - Priya: Checked out, see you at the airport
09/12/2024, 14:02 - Meera: Boarding. Thanks for the best weekend 💛
09/12/2024, 14:05 - Alex: Splitting costs tonight, I'll send the sheet
09/12/2024, 14:06 - Rahul: *Already* dreading that sheet
09/12/2024, 19:30 - Alex: Home. Miss it already`;
