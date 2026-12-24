# Destinations américaines ajoutées le 19 déc. 2026 (petits budgets et trajets faciles depuis New York).
# Même format que destinations_a.py. Les destinations sans avion sont dans GROUND :
# id -> (durée en minutes depuis Manhattan, texte du trajet), utilisés à la place du vol.
D = [
("philadelphie","Philadelphie","US","nam",39.95,-75.17,"PHL",1,None,"v",2,"Pennsylvanie, à 150 km au sud-ouest de New York"),
("baltimore","Baltimore","US","nam",39.29,-76.61,"BWI",1,None,"v",2,"Maryland, port de la baie de Chesapeake"),
("washington","Washington","US","nam",38.90,-77.04,"DCA",1,None,"v",3,"capitale fédérale, musées nationaux gratuits"),
("boston","Boston","US","nam",42.36,-71.06,"BOS",1,None,"v",3,"Massachusetts, Nouvelle-Angleterre"),
("hudson","Beacon et Cold Spring (vallée de l'Hudson)","US","nam",41.50,-73.97,"HPN",1,None,"vrn",2,"vallée de l'Hudson, à 1 h 20 au nord de Manhattan"),
("catskills","Les Catskills","US","nam",42.20,-74.22,"ALB",1,None,"rn",2,"montagnes de l'État de New York, à 2 h 30 au nord"),
("pittsburgh","Pittsburgh","US","nam",40.44,-80.00,"PIT",1,None,"v",2,"ouest de la Pennsylvanie, au confluent de trois rivières"),
("chicago","Chicago","US","nam",41.88,-87.63,"ORD",1,None,"v",3,"Illinois, au bord du lac Michigan"),
("nashville","Nashville","US","nam",36.16,-86.78,"BNA",1,None,"v",3,"Tennessee, capitale de la musique country"),
("memphis","Memphis","US","nam",35.15,-90.05,"MEM",1,None,"v",2,"Tennessee, au bord du Mississippi, blues et soul"),
("sanantonio","San Antonio","US","nam",29.42,-98.49,"SAT",1,None,"v",2,"centre-sud du Texas, missions espagnoles"),
("albuquerque","Albuquerque","US","nam",35.08,-106.65,"ABQ",0,None,"vn",2,"centre du Nouveau-Mexique, désert et culture pueblo"),
("tucson","Tucson","US","nam",32.22,-110.97,"TUS",0,None,"vn",2,"sud de l'Arizona, désert de cactus saguaros"),
("grandcanyon","Le Grand Canyon (rive sud)","US","nam",36.06,-112.14,"PHX",1,"bus Groome 3 h 45 depuis l'aéroport de Phoenix","rn",3,"nord de l'Arizona, parc national"),
]
GROUND = {
    "philadelphie": (90, "train Amtrak 1 h 20, ou bus 2 h, depuis Manhattan"),
    "baltimore": (150, "train Amtrak 2 h 15 à 2 h 45 depuis Manhattan"),
    "washington": (195, "train Amtrak 3 h à 3 h 30, ou bus 4 h 30, depuis Manhattan"),
    "boston": (240, "train Amtrak 3 h 45 à 4 h 15, ou bus 4 h 30, depuis Manhattan"),
    "hudson": (80, "train Metro-North 1 h 20 depuis Grand Central"),
    "catskills": (165, "bus Trailways 2 h 30 à 3 h depuis Port Authority"),
}
