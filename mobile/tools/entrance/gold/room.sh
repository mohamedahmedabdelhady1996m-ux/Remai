cd /tmp/r; for w in left right shaft; do /tmp/b/v/bin/python room.py tall $w 900 24; done; for w in left right shaft; do /tmp/b/v/bin/python room.py wide $w 1600 20; done; echo done > room.ok
for x in 1; do /tmp/b/v/bin/python room.py tall shaft 900 24; done; echo ok > shaft.ok
