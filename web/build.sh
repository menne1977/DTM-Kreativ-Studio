#!/bin/sh
# Setzt die Web-App aus web/src zusammen und legt sie als index.html in die APK-Assets.
cd "$(dirname "$0")/src" || exit 1
{ cat part1.html a.js b.js c.js d.js e.js f.js g.js h.js i.js i2.js j.js k.js l.js m.js n.js o.js p.js q.js r.js s.js t.js u.js v.js w.js x.js y.js z.js aa.js bb.js cc.js dd.js ee.js; printf '\n</script>\n</body>\n</html>\n'; } > ../../app/src/main/assets/index.html
cp ../../app/src/main/assets/index.html "../DTM Kreativ-Studio.html"
echo "index.html erstellt"
