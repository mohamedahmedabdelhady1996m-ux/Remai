cd /tmp/s2; B=/tmp/b/v/bin/python
G(){ $B goods.py $1 1152 1536 36 hi/$1.png >>r.log 2>&1; echo $1 $(date +%T) >>done.txt; }
P(){ $B people.py $1 "$2" $3 1152 $4 14 hi/$5.png $6 $7 >>r.log 2>&1; echo $5 $(date +%T) >>done.txt; }
P abaya '#EFC6C4' 3.4 2048 abaya-tall full .62
P bag '#F2D2BE' 1.75 2048 bag-tall obj .6
P teal '#CFE0D6' 3.4 2048 teal-tall full .68
P pump '#E9D3C2' 1.35 2048 pump-tall obj .6
[ -f c-gown.png ] && P gown '#EDBFC3' 3.4 2048 gown-tall full .68
$B goods.py ring 1152 2048 44 hi/ring-tall.png >>r.log 2>&1
G layers; G pearl
P tealbag '#CBE0E0' 1.7 1536 tealbag obj .66
P abayab '#E9D6D2' 3.4 1536 abayab full .7
G bangles; G solitaire
P shirt '#EED6C6' 2.6 1536 shirt bust .6
G crescent
P cord '#EFC9D0' 2.9 1536 cord bust .68
G lipstick; G sunglasses
P scarf '#F0C6CC' 2.6 1536 scarf bust .55
G chain; G makeup
P poncho '#E3CFC4' 2.4 1536 poncho hang .56
P floral '#C9DCEB' 1.35 1536 floral obj .66
G ring; echo ALL >>done.txt
