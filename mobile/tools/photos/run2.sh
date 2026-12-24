cd /tmp/s; while kill -0 552 2>/dev/null; do sleep 1; done
G(){ /tmp/b/v/bin/python goods.py $1 1152 1536 40 hi/$1.png; }
Q(){ /tmp/b/v/bin/python people.py $1 "$2" $3 1152 $4 ${7:-40} hi/$5.png $6 $8; }
P(){ Q "$1" "$2" $3 $4 $5 "$6" 40 $7; }
P abaya '#8A6A48' 3.4 2048 abaya-tall full .5
G layers
P bag '#74421F' 1.75 2048 bag-tall obj .5
P teal '#1F4B4A' 3.4 2048 teal-tall full .62
P pump '#6B5138' 1.35 2048 pump-tall obj .5
G pearl
P tealbag '#1D4348' 1.7 1536 tealbag obj .6
P abayab '#4A4440' 3.4 1536 abayab full .62
G bangles
G solitaire
P shirt '#6B5236' 2.6 1536 shirt bust .5
G crescent
P cord '#4E1C2E' 2.9 1536 cord bust .62
G lipstick
G sunglasses
P scarf '#7A4550' 2.6 1536 scarf bust .42
G chain
G makeup
P poncho '#7A6A55' 2.4 1536 poncho hang .5
P floral '#23466B' 1.35 1536 floral obj .6
G ring
/tmp/b/v/bin/python goods.py ring 1152 2048 56 hi/ring-tall.png
