# سِكّة · مدن على البحر | Sikka Market

محاكاة عربية فردية في خمس مدن. اختر نقطة بداية ثم جرّب وردية عمل، واشترِ سلعة، وراجع تكاليف السفر والطاقة المتبقية قبل نهاية اليوم. استخدم شاشة الحفظ لتصدير رمز تقدّمك الشخصي. استعد فقط الرموز التي صدّرتها بنفسك.

An offline, single-player Arabic city simulator. Explore a local 3D waterfront, choose a career, and compare jobs, trade routes and housing. The catalogue includes 320 products and 100 professions. Prices and rewards are fictional.

The public web edition uses local SVG graphics and a procedural city. It has no authentication, shared rooms, chat, server endpoints or native iOS project. WebGL may fall back to Canvas rendering, depending on the device.

## التشغيل | Run

نزّل **Code → Download ZIP**. فك الضغط وافتح **index.html** مع إبقاء باقي الملفات في المجلد نفسه. اللعبة تحفظ على المتصفح الحالي فقط. مسح بيانات الموقع يمسح التقدّم.

Open **index.html** from an extracted copy. For stable browser storage, you can instead run the following from the project directory, then open http://127.0.0.1:8080 in a modern browser.

~~~sh
python3 -m http.server --bind 127.0.0.1 8080
~~~

No build step or external requests. Use **node --test game.test.js** with Node 18+ for rules and menu checks using a simulated DOM. Graphics, touch interaction and sound require a real device check.

## Contributing

Report the browser, steps, and expected result using a new game. Avoid sharing save data. Please include a test for any change to game rules. Original code is available under [Apache-2.0](LICENSE).
