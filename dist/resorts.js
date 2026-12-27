// Each area shares one resort-hopping day. Stable IDs also identify stamps in trip files.
;(()=>{
const root='https://disneyworld.disney.go.com/'
const rows=[
// key, hotel, Disney slug, banner, detail, detail art, meal, meal art, transport, transport art, planning tip
['con','Contemporary','contemporary-resort',0,'Find the five-legged goat',48,'California Grill',32,'Monorail through the tower',23,'Look high on the Grand Canyon Concourse for Mary Blair’s mural. Count the legs on the goats. Bay Lake Tower shares this stop.'],
['poly','Polynesian Village','polynesian-resort',1,'Lobby tiki carving',49,'Pineapple Lanai',28,'Resort Monorail at the Polynesian',71,'Look inside the Great Ceremonial House, then head outside for a DOLE Whip. Check the evening Electrical Water Pageant schedule.'],
['grand','Grand Floridian','grand-floridian-resort-and-spa',2,'Stained-glass skylights',50,'Grand Floridian Café',33,'Walk to Magic Kingdom',25,'Look up in the main lobby. Check the waterfront walking path before counting on it. The Resort Monorail is another option.'],
['lodge','Wilderness Lodge','wilderness-lodge-resort',3,'Hunt for fireplace fossils',51,'Story Book Dining at Artist Point',34,'Lodge boat to Magic Kingdom',24,'Examine the stone around the lobby fireplace. The layers tell a Grand Canyon story. Includes Boulder Ridge and Copper Creek.'],
['fort','Fort Wilderness','campsites-at-fort-wilderness-resort',4,'Tri-Circle-D Ranch horses',27,'Trail’s End Restaurant',35,'Fort boat to Magic Kingdom',74,'Look for the Dragon Calliope at the Settlement stable. Allow extra time for an internal bus from the Outpost. Cabins and campsites share this stop.'],
['jambo','Animal Kingdom Lodge','animal-kingdom-lodge',5,'Jambo House African art',53,'Boma',36,'Jambo House bus ride',75,'Ask for the Wildlife Field Guide at the front desk. Look out over the savanna from the public viewing area. Animals come and go.'],
['kidani','Kidani Village','animal-kingdom-villas-kidani',21,'Sunset Savanna overlook',69,'Sanaa',46,'Kidani Village bus ride',26,'Head for the overlook off the lobby. Leave extra time if you’re going between Kidani Village and Jambo House.'],
['beach','Beach Club','beach-club-resort',6,'Lighthouse at the dock',54,'Beaches & Cream Soda Shop',37,'Walk to EPCOT',73,'Find the lighthouse on Crescent Lake. The path to EPCOT ends at International Gateway. Going inside the park requires admission.'],
['yacht','Yacht Club','yacht-club-resort',7,'Find the lobby globe',55,'Yachtsman Steakhouse',38,'FriendShip boat to Studios',74,'Can you find home on the globe? Look for the shared boat dock near the lighthouse. Check which way the next boat is heading.'],
['board','BoardWalk','boardwalk-inn',8,'Miniature lobby carousel',56,'Flying Fish',39,'Walk to Hollywood Studios',25,'Start inside the inn for the tiny carousel. The waterfront has carnival games and Surrey bike rentals. Check prices before playing.'],
['riv','Riviera','riviera-resort',9,'Two storybook mosaics',57,'Topolino’s Terrace',40,'Riviera Skyliner',22,'Follow the archway toward the Skyliner. Look for lanterns on one side and a nighttime flight on the other. The mosaics make a nice rain break.'],
['carib','Caribbean Beach','caribbean-beach-resort',10,'Explore Old Port Royale',58,'Centertown Market',41,'Skyliner transfer station',70,'Old Port Royale and the main Skyliner station are separate stops. Leave time to walk between them. Check your line before boarding.'],
['cor','Coronado Springs','coronado-springs-resort',11,'Gran Destino lanterns',59,'Toledo',42,'Coronado Springs bus ride',26,'Pause on the upper lobby level to take in the lanterns. Toledo is at the top of Gran Destino Tower. Check dinner reservations.'],
['river','Port Orleans Riverside','port-orleans-resort-riverside',12,'Riverside mill wheel',12,'Riverside Mill Food Court',43,'Riverside boat to Springs',72,'Look for the turning wheel at the mill. Check carriage ride times and fees. French Quarter is a separate resort along the river.'],
['fq','Port Orleans French Quarter','port-orleans-resort-french-quarter',13,'Wrought-iron balconies',13,'The Beignet Café',29,'French Quarter boat to Springs',72,'Count different balcony patterns on the way to the beignets. Riverboats can pause for weather or water conditions.'],
['key','Old Key West','old-key-west-resort',14,'Find the lighthouse',62,'Olivia’s Café',44,'Old Key West boat to Springs',24,'Start at Hospitality House for dining and the dock. Look for the small lighthouse from the waterfront.'],
['saratoga','Saratoga Springs','saratoga-springs-resort-and-spa',15,'Carriage House horse portraits',63,'The Artist’s Palette',45,'Walk to Disney Springs',25,'Look for the horse portraits in the Carriage House. Check the path to Disney Springs before setting off. Includes the Treehouse Villas.'],
['pop','Pop Century','pop-century-resort',16,'Spot a giant yo-yo',16,'Everything POP',76,'Pop Century Skyliner',70,'Walk along Hourglass Lake to the bridge. Pop Century and Art of Animation share a Skyliner station.'],
['aoa','Art of Animation','art-of-animation-resort',17,'Cars courtyard',65,'Landscape of Flavors',47,'Art of Animation Skyliner',22,'Follow the oversized paintbrushes to the animation buildings. The Skyliner station is on the bridge toward Pop Century.'],
['movies','All-Star Movies','all-star-movies-resort',18,'Movie at The Reel Spot',66,'World Premiere Food Court',77,'All-Star Movies bus ride',26,'Look for the giant dalmatians. Staying here? Check the activity calendar for an outdoor movie and a weather backup.'],
['music','All-Star Music','all-star-music-resort',19,'Giant drum',67,'Intermission Food Court',78,'All-Star Music bus ride',26,'Find the piano keys, then look for a drum taller than you. Check the bus stop signs for your destination.'],
['sports','All-Star Sports','all-star-sports-resort',20,'Count the surfboards',68,'End Zone Food Court',79,'All-Star Sports bus ride',26,'Look for the towering surfboards. If you have time, follow the walking route linking the three All-Star resorts.']
]
const hotels={},items={},lands=[]
for(const [key,name,slug,art,detail,scene,meal,food,route,ride,tip] of rows){
 lands.push(name)
 hotels[name]={key,art,tip,url:root+'resorts/'+slug+'/'}
 const dining=[28,29,35,41,43,45,47,76,77,78,79].includes(food)?25:75
 for(const [suffix,title,kind,min,index,flag] of [
   ['visit',name,'break',10,art],['spot',detail,'break',key==='movies'?100:10,scene,key==='movies'?'Check schedule':''],
   ['meal',meal,'food',dining,food,dining===75?'Check dining':''],['ride',route,'ride',25,ride]
 ]){
  const id=key+suffix
  items[id]={name:title,kind,min,art:index,land:name,flag}
 }
}
const goals={}
function badge(key,name,icon,...ids){goals[key]={name,icon,ids}}
badge('trio','Monorail mysteries','moment','conspot','polyspot','grandspot')
badge('lagoon','Crescent Lake stroll','ride','beachspot','yachtspot','boardspot')
badge('sky','Under the Skyliner','ride','popspot','rivspot','caribspot')
badge('wild','Savanna to supper','food','jambospot','kidanispot','kidanimeal')
badge('river','Down by the river','moment','riverspot','fqspot','fqmeal')
badge('stars','Larger than life','park','moviesvisit','musicspot','sportsspot')
badge('pine','Pines and ponies','moment','lodgespot','fortspot','fortmeal')
window.PARKS.resorts={name:'Resorts',lands,items,hotels,goals,links:{
 'Resort guide':root+'resorts/','Parking':root+'guest-services/parking/',
 'Boats':root+'guest-services/water-transportation/','Skyliner':root+'guest-services/disney-skyliner/'
}}
})()
