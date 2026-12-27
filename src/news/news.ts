// News: release notes (what changed), what's coming, and known problems being
// fixed. One list, shown in the game (the News page, src/ui/news.ts) and on
// the website (tardigeddon.com/news). The website's build also publishes it
// as /news.json, which the game fetches (src/news/feed.ts), so the apps show
// new posts without an app update. See docs/NEWS.md.
//
// To post: add an entry at the top, in all six languages (tests/news.test.ts
// checks), and merge: the website deploy puts it everywhere. Plain text only:
// a line starting "- " is a bullet point. Never reuse or change an id (it
// marks a post as read).
//
// The roadmap is the same list (src/news/roadmap.ts): a "coming" post with a
// `stage` is a roadmap item players can vote on, and the update that delivers
// it says `ships: '<its id>'`, which turns the item into "Shipped". See docs/ROADMAP.md.

import type { Lang } from '../i18n/i18n';

/** update: release notes; coming: on its way; issue: a known problem (with `fixed` once it is). */
export type NewsKind = 'update' | 'coming' | 'issue';

/** Where a "coming" post sits on the roadmap: being worked on now, up next, or further off. */
export type NewsStage = 'now' | 'next' | 'later';

export interface NewsText {
  title: string;
  /** Paragraphs; a line starting "- " is a bullet point. */
  body: string[];
}

export interface NewsPost {
  /** Unique and never changed: "2026-10-28-cpu". */
  id: string;
  /** YYYY-MM-DD: when it was released or posted; for "coming", when it's expected. */
  date: string;
  kind: NewsKind;
  /** A known problem: the day it was fixed (it then shows as fixed). */
  fixed?: string;
  /** Coming only: its roadmap column (no stage counts as 'next'). The roadmap shows no dates: players read them as promises. */
  stage?: NewsStage;
  /** An update only: the id of the "coming" post it delivers. That post then shows as Shipped, with this update's date. */
  ships?: string;
  text: Record<Lang, NewsText>;
}

export const NEWS_LANGS: Lang[] = ['en', 'es', 'pt-BR', 'de', 'fr', 'ja'];

export const NEWS: NewsPost[] = [
  {
    id: '2026-12-27-account-check',
    date: '2026-12-27',
    kind: 'update',
    text: {
      en: { title: 'Account security', body: ['Email registration and password reset requests now include a security check. On an older app, update or use tardigeddon.com/play.'] },
      es: { title: 'Seguridad de la cuenta', body: ['El registro por correo y las solicitudes para restablecer la contraseña ahora incluyen una comprobación de seguridad. Actualiza la aplicación o usa tardigeddon.com/play.'] },
      'pt-BR': { title: 'Segurança da conta', body: ['O cadastro por e-mail e os pedidos de redefinição de senha agora têm uma verificação de segurança. Atualize o aplicativo ou use tardigeddon.com/play.'] },
      de: { title: 'Kontosicherheit', body: ['Bei der Registrierung per E-Mail und beim Anfordern eines neuen Passworts gibt es jetzt eine Sicherheitsprüfung. Aktualisiere die App oder nutze tardigeddon.com/play.'] },
      fr: { title: 'Sécurité du compte', body: ['Un contrôle de sécurité protège désormais les inscriptions par e-mail et les demandes de réinitialisation du mot de passe. Mets à jour ton application ou utilise tardigeddon.com/play.'] },
      ja: { title: 'アカウントの安全対策', body: ['メールでの登録とパスワード再設定の申請にセキュリティチェックを追加しました。古いアプリをお使いの場合は、更新するか tardigeddon.com/play をご利用ください。'] },
    },
  },
  {
    id: '2026-12-17-rewards',
    date: '2026-12-17',
    kind: 'update',
    text: {
      en: { title: 'Gifts and private matches', body: ['Gifts require purchased coins. Private matches only earn XP and Slime under the daily CPU limits.'] },
      es: { title: 'Regalos y partidas privadas', body: ['Los regalos requieren monedas compradas. Las partidas privadas solo dan XP y Slime con los límites diarios de la CPU.'] },
      'pt-BR': { title: 'Presentes e partidas privadas', body: ['Presentes exigem moedas compradas. Partidas privadas só dão XP e Slime com os limites diários da CPU.'] },
      de: { title: 'Geschenke und private Spiele', body: ['Geschenke kosten gekaufte Münzen. Private Spiele bringen nur XP und Slime bis zum täglichen CPU-Limit.'] },
      fr: { title: 'Cadeaux et parties privées', body: ['Les cadeaux nécessitent des pièces achetées. Les parties privées rapportent uniquement des XP et du Slime dans les limites quotidiennes du mode CPU.'] },
      ja: { title: 'ギフトとプライベート対戦', body: ['ギフトには購入したコインが必要です。プライベート対戦では、CPU戦と同じ1日の上限までXPとスライムだけを獲得できます。'] },
    },
  },
  {
    id: '2026-12-14-results-fit',
    date: '2026-12-14',
    kind: 'update',
    text: {
      en: {
        title: 'The results fit your phone',
        body: [
          'After a match on a phone, the winner’s name and all the buttons are now always on the screen. Before, the results opened scrolled down, with the winner off the top.',
          '- The match’s numbers sit beside your XP and Today’s goals, so there’s much less to scroll.',
          '- The daily challenge’s result fits the same way.',
        ],
      },
      es: {
        title: 'Los resultados caben en tu móvil',
        body: [
          'Al terminar una partida en el móvil, el nombre del ganador y todos los botones están ahora siempre en pantalla. Antes, los resultados se abrían desplazados hacia abajo y el ganador quedaba fuera por arriba.',
          '- Los números de la partida van al lado de tu XP y los objetivos de Hoy, así que hay que desplazarse mucho menos.',
          '- El resultado del desafío diario se ajusta igual.',
        ],
      },
      'pt-BR': {
        title: 'Os resultados cabem no seu celular',
        body: [
          'Depois de uma partida no celular, o nome do vencedor e todos os botões agora ficam sempre na tela. Antes, os resultados abriam rolados para baixo, com o vencedor fora da tela, lá em cima.',
          '- Os números da partida ficam ao lado do seu XP e das metas de Hoje, então há bem menos para rolar.',
          '- O resultado do desafio diário se ajusta do mesmo jeito.',
        ],
      },
      de: {
        title: 'Das Ergebnis passt auf dein Handy',
        body: [
          'Nach einem Spiel auf dem Handy sind der Name des Siegers und alle Tasten jetzt immer zu sehen. Vorher war das Ergebnis beim Öffnen nach unten gescrollt und der Sieger oben aus dem Bild.',
          '- Die Zahlen zum Spiel stehen neben deinen XP und den Zielen von Heute, du musst also viel weniger scrollen.',
          '- Das Ergebnis der täglichen Herausforderung passt sich genauso an.',
        ],
      },
      fr: {
        title: 'Les résultats tiennent sur ton téléphone',
        body: [
          'Après une partie sur téléphone, le nom du gagnant et tous les boutons sont maintenant toujours à l’écran. Avant, les résultats s’ouvraient défilés vers le bas, et le gagnant était caché en haut.',
          '- Les chiffres de la partie sont à côté de tes XP et des objectifs d’Aujourd’hui : il y a bien moins à faire défiler.',
          '- Le résultat du défi du jour s’adapte de la même façon.',
        ],
      },
      ja: {
        title: '試合結果がスマホの画面に収まるようになりました',
        body: [
          'スマホで試合が終わったとき、勝者の名前とすべてのボタンがいつも画面に表示されるようになりました。これまでは結果が下にスクロールした状態で開き、勝者の名前が画面の上に隠れていました。',
          '- 試合の数字がXPや「今日」の目標の横に並ぶので、スクロールがずっと少なくなりました。',
          '- デイリーチャレンジの結果も同じように収まります。',
        ],
      },
    },
  },
  {
    id: '2026-12-13-drag-to-throw',
    date: '2026-12-13',
    kind: 'update',
    text: {
      en: {
        title: 'Drag, see the curve, let go to throw',
        body: [
          'Throwing by dragging now works straight away: put a finger (or the mouse) on your tardigrade, drag out to see how the shot will fly, and let go to throw.',
          '- The throw always has the power shown, even after a quick flick.',
          '- Let go close to your tardigrade, or add a second finger, to cancel.',
          '- Prefer the Fire button? Choose Aim or Off with the ? button in a match, or in Settings → Game controls. Your choice is now remembered on your device.',
          '- The first lesson in Tardi School shows you how it’s done.',
          '- Every medal, like Big hit or Long shot, now pops up in the middle of the screen, not at the side.',
          '- When the view moves in on the winner, names and speech bubbles stay a normal size.',
        ],
      },
      es: {
        title: 'Arrastra, mira la curva y suelta para lanzar',
        body: [
          'Lanzar arrastrando ya funciona desde el principio: pon un dedo (o el ratón) sobre tu tardígrado, arrastra hacia fuera para ver cómo volará el disparo y suelta para lanzar.',
          '- El lanzamiento siempre lleva la potencia que se muestra, aunque el gesto sea rápido.',
          '- Suelta cerca de tu tardígrado, o pon un segundo dedo, para cancelar.',
          '- ¿Prefieres el botón Disparo? Elige Apuntar o No con el botón ? durante la partida, o en Ajustes → Controles del juego. Tu elección ahora se guarda en tu dispositivo.',
          '- La primera lección de la Escuela Tardi te enseña cómo se hace.',
          '- Todas las medallas, como Golpetazo o Tiro lejano, aparecen ahora en el centro de la pantalla, no a un lado.',
          '- Cuando la cámara se acerca al ganador, los nombres y los bocadillos mantienen un tamaño normal.',
        ],
      },
      'pt-BR': {
        title: 'Arraste, veja a curva e solte para lançar',
        body: [
          'Lançar arrastando agora funciona de primeira: ponha um dedo (ou o mouse) no seu tardígrado, arraste para fora para ver como o tiro vai voar e solte para lançar.',
          '- O lançamento sempre sai com a força mostrada, mesmo num gesto rápido.',
          '- Solte perto do seu tardígrado, ou ponha um segundo dedo, para cancelar.',
          '- Prefere o botão Atirar? Escolha Mirar ou Desligado no botão ? durante a partida, ou em Configurações → Controles do jogo. Sua escolha agora fica guardada no seu aparelho.',
          '- A primeira lição da Escola Tardi mostra como se faz.',
          '- Todas as medalhas, como Pancada e Tiro de longe, agora aparecem no meio da tela, não no canto.',
          '- Quando a câmera se aproxima do vencedor, os nomes e os balões de fala ficam em tamanho normal.',
        ],
      },
      de: {
        title: 'Ziehen, Flugkurve sehen, loslassen und werfen',
        body: [
          'Werfen per Ziehen klappt jetzt sofort: Leg einen Finger (oder die Maus) auf dein Bärtierchen, zieh nach außen, sieh dir die Flugkurve an und lass zum Werfen los.',
          '- Der Wurf hat immer die angezeigte Kraft, auch wenn du nur kurz wischst.',
          '- Lass nah an deinem Bärtierchen los oder nimm einen zweiten Finger dazu, um abzubrechen.',
          '- Lieber mit der Feuer-Taste? Wähle im Spiel mit der ?-Taste oder unter Einstellungen → Spielsteuerung „Zielen“ oder „Aus“. Deine Wahl bleibt jetzt auf deinem Gerät gespeichert.',
          '- Die erste Lektion der Tardi-Schule zeigt dir, wie es geht.',
          '- Alle Medaillen, etwa Volltreffer oder Weitschuss, erscheinen jetzt in der Bildschirmmitte statt am Rand.',
          '- Wenn die Kamera auf den Sieger zoomt, bleiben Namen und Sprechblasen normal groß.',
        ],
      },
      fr: {
        title: 'Glisse, regarde la courbe, relâche pour lancer',
        body: [
          'Lancer en glissant marche maintenant tout de suite : pose un doigt (ou la souris) sur ton tardigrade, glisse vers l’extérieur pour voir la trajectoire, puis relâche pour lancer.',
          '- Le lancer a toujours la puissance affichée, même après un geste rapide.',
          '- Relâche près de ton tardigrade, ou pose un deuxième doigt, pour annuler.',
          '- Tu préfères le bouton Tir ? Choisis Viser ou Non avec le bouton ? pendant une partie, ou dans Réglages → Commandes de jeu. Ton choix est maintenant gardé sur ton appareil.',
          '- La première leçon de l’École des tardis te montre comment faire.',
          '- Toutes les médailles, comme Gros coup ou Tir lointain, s’affichent maintenant au milieu de l’écran, plus sur le côté.',
          '- Quand la vue se rapproche du vainqueur, les noms et les bulles gardent une taille normale.',
        ],
      },
      ja: {
        title: 'ドラッグして軌道を見て、離して投げる',
        body: [
          'ドラッグで投げる操作が、最初から使えるようになりました。クマムシに指（またはマウス）を置き、外へドラッグすると飛び方が見え、離すと投げます。',
          '- すばやく操作しても、必ず表示されたパワーで投げます。',
          '- クマムシの近くで離すか、2本目の指を置くとキャンセルできます。',
          '- 発射ボタンのほうが好きなら、試合中の？ボタンか、設定 → ゲーム操作で「狙う」か「オフ」を選べます。選んだ設定は端末に保存されるようになりました。',
          '- クマムシ学校の最初のレッスンで、やり方を見られます。',
          '- 大ダメージやロングショットなどのメダルは、すべて画面の端ではなく中央に表示されます。',
          '- 勝者にズームしたときも、名前と吹き出しは普通の大きさのままです。',
        ],
      },
    },
  },
  {
    id: '2026-12-12-older-apps-online',
    date: '2026-12-12',
    kind: 'issue',
    fixed: '2026-12-12',
    text: {
      en: { title: 'Online play in older versions of the app', body: ['For a couple of days, iPhone and Android apps that hadn’t been updated couldn’t play online and were told to reload the page. They can play online again. Online Rope Race needs the latest version, because its finish line is new.'] },
      es: { title: 'Juego en línea en versiones antiguas de la app', body: ['Durante un par de días, las apps de iPhone y Android sin actualizar no podían jugar en línea y pedían recargar la página. Ya pueden volver a jugar en línea. La Carrera de Cuerda en línea necesita la última versión, porque su línea de meta es nueva.'] },
      'pt-BR': { title: 'Jogo online em versões antigas do app', body: ['Por alguns dias, os apps de iPhone e Android que não tinham sido atualizados não conseguiam jogar online e pediam para recarregar a página. Eles já podem jogar online de novo. A Corrida de Corda online precisa da versão mais recente, porque a linha de chegada é nova.'] },
      de: { title: 'Online spielen mit älteren Versionen der App', body: ['Ein paar Tage lang konnten iPhone- und Android-Apps ohne Update nicht online spielen und sollten die Seite neu laden. Jetzt können sie wieder online spielen. Das Seilrennen braucht online die neueste Version, weil seine Ziellinie neu ist.'] },
      fr: { title: 'Le jeu en ligne dans les anciennes versions de l’app', body: ['Pendant quelques jours, les apps iPhone et Android non mises à jour ne pouvaient plus jouer en ligne et demandaient de recharger la page. Elles peuvent de nouveau jouer en ligne. La Course à la corde en ligne demande la dernière version, car sa ligne d’arrivée est nouvelle.'] },
      ja: { title: '古いバージョンのアプリでのオンラインプレイ', body: ['数日間、更新していないiPhoneとAndroidのアプリではオンラインで遊べず、ページの再読み込みを求められていました。現在は再びオンラインで遊べます。オンラインのロープレースはゴールラインが新しくなったため、最新バージョンが必要です。'] },
    },
  },
  {
    id: '2026-12-10-phone-home-fix',
    date: '2026-12-10',
    kind: 'update',
    text: {
      en: { title: 'Phone home screen and Rope Race CPU fixes', body: ['On phones, Map editor and Guide no longer sit off the bottom of the home screen, and news like the winter festival no longer covers PLAY. The Rope Race CPU is now between its old speed and last update’s: quicker than before, still beatable on Normal.'] },
      es: { title: 'Arreglos en la pantalla de inicio del móvil y la CPU de la Carrera de Cuerda', body: ['En el móvil, el Editor de mapas y la Guía ya no quedan fuera de la parte de abajo de la pantalla de inicio, y las novedades como el festival de invierno ya no tapan JUGAR. La CPU de la Carrera de Cuerda va ahora a medio camino entre su velocidad antigua y la de la última actualización: más rápida que antes, pero en Normal se le sigue pudiendo ganar.'] },
      'pt-BR': { title: 'Correções na tela inicial do celular e na CPU da Corrida de Corda', body: ['No celular, o Editor de mapas e o Guia não ficam mais para fora da parte de baixo da tela inicial, e novidades como o festival de inverno não cobrem mais o JOGAR. A CPU da Corrida de Corda agora fica entre a velocidade antiga e a da última atualização: mais rápida que antes, mas ainda dá para vencer no Normal.'] },
      de: { title: 'Fixes für den Startbildschirm am Handy und die Seilrennen-CPU', body: ['Am Handy ragen Karteneditor und Anleitung nicht mehr unten aus dem Startbildschirm, und Neuigkeiten wie das Winterfest verdecken SPIELEN nicht mehr. Die Seilrennen-CPU liegt jetzt zwischen ihrem alten Tempo und dem des letzten Updates: schneller als zuletzt, auf Normal aber weiter zu schlagen.'] },
      fr: { title: 'Corrections de l’écran d’accueil sur téléphone et du CPU de la Course à la corde', body: ['Sur téléphone, l’Éditeur de cartes et le Guide ne dépassent plus en bas de l’écran d’accueil, et les nouveautés comme le festival d’hiver ne cachent plus JOUER. Le CPU de la Course à la corde est maintenant entre son ancienne vitesse et celle de la dernière mise à jour : plus rapide qu’avant, mais toujours battable en Normal.'] },
      ja: { title: 'スマホのホーム画面とロープレースCPUの修正', body: ['スマホで、マップエディターとガイドがホーム画面の下にはみ出さなくなり、冬祭りなどのお知らせが「プレイ」を隠さなくなりました。ロープレースのCPUは、以前の速さと前回のアップデートの速さの中間になりました。前回より速くなりましたが、ノーマルなら勝てます。'] },
    },
  },
  {
    id: '2026-12-13-rope-race-fair',
    date: '2026-12-13',
    kind: 'update',
    text: {
      en: { title: 'Rope Race: a finish line, and a fairer CPU', body: ['The end of every Rope Race course is now a finish line from top to bottom: cross it at any height, swinging, flying or walking, and you’re done. No more dropping down to touch the flag. The CPU also races like a person now: it takes a moment to aim, reacts between swings and sometimes fluffs one, so Normal is beatable with a good run.'] },
      es: { title: 'Carrera de Cuerda: línea de meta y una CPU más justa', body: ['El final de cada recorrido de la Carrera de Cuerda es ahora una línea de meta de arriba abajo: crúzala a cualquier altura, balanceándote, volando o andando, y habrás terminado. Ya no hace falta bajar a tocar la bandera. La CPU también corre como una persona: tarda un momento en apuntar, reacciona entre balanceos y a veces falla uno, así que en Normal se le puede ganar con una buena carrera.'] },
      'pt-BR': { title: 'Corrida de Corda: linha de chegada e uma CPU mais justa', body: ['O fim de cada percurso da Corrida de Corda agora é uma linha de chegada de cima a baixo: cruze em qualquer altura, balançando, voando ou andando, e pronto. Não precisa mais descer para tocar a bandeira. A CPU também corre como uma pessoa: leva um momento para mirar, reage entre os balanços e às vezes erra um, então no Normal dá para vencer com uma boa corrida.'] },
      de: { title: 'Seilrennen: eine Ziellinie und eine fairere CPU', body: ['Am Ende jeder Seilrennen-Strecke ist jetzt eine Ziellinie von oben bis unten: Überquere sie in jeder Höhe, schwingend, fliegend oder laufend, und du bist im Ziel. Kein Runterfallen mehr, um die Flagge zu berühren. Die CPU fährt jetzt auch wie ein Mensch: Sie zielt kurz, reagiert zwischen den Schwüngen und verpatzt manchmal einen, also ist Normal mit einem guten Lauf zu schlagen.'] },
      fr: { title: 'Course à la corde : une ligne d’arrivée et un CPU plus juste', body: ['La fin de chaque parcours de Course à la corde est maintenant une ligne d’arrivée de haut en bas : franchis-la à n’importe quelle hauteur, en te balançant, en volant ou en marchant, et c’est fini. Plus besoin de descendre toucher le drapeau. Le CPU court aussi comme une personne : il prend un instant pour viser, réagit entre les balancements et en rate parfois un, donc en Normal, on peut le battre avec une bonne course.'] },
      ja: { title: 'ロープレース：ゴールラインと公平になったCPU', body: ['ロープレースのコースの終わりが、上から下までのゴールラインになりました。ロープでも、飛んでいても、歩いていても、どの高さでも横切ればゴールです。旗に触るために下まで落ちる必要はもうありません。CPUも人のように走るようになりました。狙うのに少し時間をかけ、スイングの合間に反応し、ときどき失敗するので、ノーマルならうまく走れば勝てます。'] },
    },
  },
  {
    id: '2026-12-12-shop-look',
    date: '2026-12-12',
    kind: 'update',
    text: {
      en: { title: 'A bigger, clearer Shop', body: ['The Shop now opens on one screen on computers too: a big showcase of featured looks, the groups to browse, and your wish list. On phones, looks are bigger and zoom in on what you get, so a hat shows as a hat. The lobby also fits the screen again.'] },
      es: { title: 'Una tienda más grande y clara', body: ['La tienda ahora abre en una sola pantalla también en el ordenador: un gran escaparate de aspectos destacados, los grupos para explorar y tu lista de deseos. En el móvil, los aspectos se ven más grandes y se acercan a lo que consigues, así que un sombrero se ve como un sombrero. Y el lobby vuelve a caber en la pantalla.'] },
      'pt-BR': { title: 'Uma loja maior e mais clara', body: ['A loja agora abre em uma só tela também no computador: uma grande vitrine de visuais em destaque, os grupos para explorar e sua lista de desejos. No celular, os visuais estão maiores e aproximam o que você ganha, então um chapéu aparece como um chapéu. E o lobby volta a caber na tela.'] },
      de: { title: 'Ein größerer, klarerer Shop', body: ['Der Shop öffnet jetzt auch am Computer auf einem Bildschirm: ein großes Schaufenster mit Looks im Rampenlicht, die Gruppen zum Stöbern und deine Wunschliste. Am Handy sind die Looks größer und zeigen das, was du bekommst, aus der Nähe, also einen Hut als Hut. Und die Lobby passt wieder auf den Bildschirm.'] },
      fr: { title: 'Une boutique plus grande et plus claire', body: ['Sur ordinateur aussi, la boutique s’ouvre maintenant sur un seul écran : une grande vitrine des looks à la une, les groupes à parcourir et ta liste d’envies. Sur téléphone, les looks sont plus grands et zooment sur ce que tu obtiens : un chapeau se voit comme un chapeau. Et le salon tient de nouveau sur l’écran.'] },
      ja: { title: '大きく見やすくなったショップ', body: ['パソコンでもショップが1画面で開くようになりました。注目の見た目の大きなショーケース、グループ、ほしいものリストが並びます。スマホでは見た目が大きくなり、手に入るものをアップで表示するので、帽子は帽子としてよく見えます。ロビーも再び画面に収まるようになりました。'] },
    },
  },
  {
    id: '2026-12-11-challenge-prizes',
    date: '2026-12-11',
    kind: 'update',
    text: {
      en: {
        title: 'Coins for the best challenge players, and looks for sharing',
        body: [
          'Every week, the daily challenges now pay free coins.',
          '- For each challenge (Targets and Rope Race): 100 coins for 1st, 60 for 2nd, 40 for 3rd and 20 for 4th to 10th, by your best run of the week.',
          '- Get gold on 5 days of the week for 20 more coins.',
          '- See your place, your gold days and the prizes on the Free stuff page, and the week’s board in each challenge.',
          '- To win coins: a confirmed email, an account a week old and 10 matches played.',
          '- Two new looks, never sold: tap Share on a match card for the Loud-hailer hat, and Share best shot for the Flashbulb sights.',
        ],
      },
      es: {
        title: 'Monedas para los mejores en los desafíos, y aspectos por compartir',
        body: [
          'Cada semana, los desafíos diarios ahora dan monedas gratis.',
          '- En cada desafío (Objetivos y Carrera de Cuerda): 100 monedas al 1.º, 60 al 2.º, 40 al 3.º y 20 del 4.º al 10.º, según tu mejor intento de la semana.',
          '- Consigue oro 5 días de la semana y gana 20 monedas más.',
          '- Mira tu puesto, tus días de oro y los premios en la página Gratis, y la tabla de la semana en cada desafío.',
          '- Para ganar monedas: correo confirmado, una cuenta de una semana y 10 partidas jugadas.',
          '- Dos aspectos nuevos que nunca se venden: toca Compartir en una tarjeta de partida para el Sombrero megáfono, y Compartir mejor disparo para la Mira de flash.',
        ],
      },
      'pt-BR': {
        title: 'Moedas para os melhores nos desafios, e visuais por compartilhar',
        body: [
          'Toda semana, os desafios diários agora dão moedas grátis.',
          '- Em cada desafio (Alvos e Corrida de Corda): 100 moedas para o 1.º, 60 para o 2.º, 40 para o 3.º e 20 do 4.º ao 10.º, pela sua melhor tentativa da semana.',
          '- Pegue ouro em 5 dias da semana e ganhe mais 20 moedas.',
          '- Veja sua posição, seus dias de ouro e os prêmios na página Grátis, e o placar da semana em cada desafio.',
          '- Para ganhar moedas: e-mail confirmado, uma conta com uma semana e 10 partidas jogadas.',
          '- Dois visuais novos, nunca vendidos: toque em Compartilhar num cartão de partida para o Chapéu megafone, e Compartilhar melhor tiro para a Mira de flash.',
        ],
      },
      de: {
        title: 'Münzen für die Besten bei den Herausforderungen, und Looks fürs Teilen',
        body: [
          'Die täglichen Herausforderungen zahlen jetzt jede Woche Gratis-Münzen.',
          '- Bei jeder Herausforderung (Ziele und Seilrennen): 100 Münzen für Platz 1, 60 für Platz 2, 40 für Platz 3 und 20 für Platz 4 bis 10, nach deinem besten Lauf der Woche.',
          '- Hol an 5 Tagen der Woche Gold und bekomm 20 Münzen extra.',
          '- Deinen Platz, deine Gold-Tage und die Preise siehst du unter Gratis, die Wochentabelle in jeder Herausforderung.',
          '- Um Münzen zu gewinnen: bestätigte E-Mail, ein Konto, das eine Woche alt ist, und 10 gespielte Matches.',
          '- Zwei neue Looks, nie zu kaufen: Tippe bei einer Match-Karte auf Teilen für den Megafon-Hut und auf Besten Schuss teilen für das Blitzlicht-Zielen.',
        ],
      },
      fr: {
        title: 'Des pièces pour les meilleurs aux défis, et des looks pour le partage',
        body: [
          'Chaque semaine, les défis du jour rapportent maintenant des pièces gratuites.',
          '- Pour chaque défi (Cibles et Course à la corde) : 100 pièces pour le 1er, 60 pour le 2e, 40 pour le 3e et 20 du 4e au 10e, selon ton meilleur essai de la semaine.',
          '- Décroche l’or 5 jours dans la semaine pour 20 pièces de plus.',
          '- Ta place, tes jours d’or et les prix sont sur la page Gratuit, et le classement de la semaine dans chaque défi.',
          '- Pour gagner des pièces : une adresse e-mail confirmée, un compte d’au moins une semaine et 10 matchs joués.',
          '- Deux nouveaux looks, jamais vendus : touche Partager sur une carte de match pour le Chapeau mégaphone, et Partager le meilleur tir pour la Visée flash.',
        ],
      },
      ja: {
        title: 'チャレンジ上位にコイン、シェアで見た目をプレゼント',
        body: [
          'デイリーチャレンジで、毎週無料コインがもらえるようになりました。',
          '- 各チャレンジ（的当てとロープレース）で、その週のベスト記録により1位100コイン、2位60、3位40、4〜10位20コイン。',
          '- 週のうち5日で金メダルを取ると、さらに20コイン。',
          '- 順位、金メダルの日数、賞品は「無料」ページで、週間ランキングは各チャレンジで見られます。',
          '- コインを獲得する条件：メール確認済み、作成から1週間以上のアカウント、10試合以上のプレイ。',
          '- 売らない新しい見た目が2つ：試合カードで「シェア」をタップするとメガホンの帽子、「ベストショットをシェア」でフラッシュ照準。',
        ],
      },
    },
  },
  {
    id: '2026-12-10-try-on',
    date: '2026-12-10',
    kind: 'update',
    ships: '2026-12-07-try-on',
    text: {
      en: {
        title: 'Try on, wish list and Their style',
        body: [
          'See a look on your own tardi before you decide.',
          '- Try on: tap Try on in the Shop. Try a hat, then a skin, then a face, and your tardi wears them all, with the total price.',
          '- Moving looks move: dances, confetti, pops, trails, ropes and parachutes play on the look’s page.',
          '- Try in practice: play a practice match wearing what you tried, as often as you like.',
          '- Wear it online: signed in, you get 3 online tries, ever. Wear a look you don’t own for one online match, and everyone sees it.',
          '- Wish list: pin up to 3 looks with ♡. A Slime look shows on your Today card with how much Slime is left to go.',
          '- Their style: in an online room, tap a player’s team to see their looks, and try any of them on.',
          '- Spotted online: looks you saw in your last online matches wait for you on the Shop’s first page.',
        ],
      },
      es: {
        title: 'Pruébatelo, lista de deseos y Su estilo',
        body: [
          'Mira un aspecto en tu propio tardi antes de decidir.',
          '- Pruébatelo: toca Probar en la tienda. Prueba un sombrero, luego una piel y luego una cara, y tu tardi los lleva todos, con el precio total.',
          '- Los aspectos con movimiento se mueven: bailes, confeti, explosiones, estelas, cuerdas y paracaídas se ven en acción en su página.',
          '- Prueba en práctica: juega una partida de práctica con lo que te probaste, todas las veces que quieras.',
          '- Llévalo en línea: con tu cuenta tienes 3 pruebas en línea, para siempre. Lleva un aspecto que no tienes durante una partida en línea, y todos lo ven.',
          '- Lista de deseos: fija hasta 3 aspectos con ♡. Un aspecto de Baba aparece en tu tarjeta de Hoy con la Baba que te falta.',
          '- Su estilo: en una sala en línea, toca el equipo de un jugador para ver sus aspectos y probarte cualquiera.',
          '- Visto en línea: los aspectos que viste en tus últimas partidas en línea te esperan en la primera página de la tienda.',
        ],
      },
      'pt-BR': {
        title: 'Experimentar, lista de desejos e Estilo deles',
        body: [
          'Veja um visual no seu próprio tardi antes de decidir.',
          '- Experimentar: toque em Experimentar na loja. Experimente um chapéu, depois uma pele e depois um rosto, e seu tardi usa todos, com o preço total.',
          '- Visuais que se mexem se mexem: danças, confete, estouros, rastros, cordas e paraquedas aparecem em ação na página deles.',
          '- Experimente no treino: jogue uma partida de treino usando o que experimentou, quantas vezes quiser.',
          '- Use online: com sua conta você tem 3 testes online, para sempre. Use um visual que você não tem em uma partida online, e todos veem.',
          '- Lista de desejos: fixe até 3 visuais com ♡. Um visual de Gosma aparece no seu cartão de Hoje com quanta Gosma falta.',
          '- Estilo deles: numa sala online, toque no time de um jogador para ver os visuais dele e experimentar qualquer um.',
          '- Visto online: visuais que você viu nas suas últimas partidas online esperam por você na primeira página da loja.',
        ],
      },
      de: {
        title: 'Anprobieren, Wunschliste und Ihr Style',
        body: [
          'Sieh dir einen Look an deinem eigenen Tardi an, bevor du dich entscheidest.',
          '- Anprobieren: Tippe im Shop auf Anprobieren. Probier einen Hut, dann eine Haut, dann ein Gesicht, und dein Tardi trägt alles, mit dem Gesamtpreis.',
          '- Bewegte Looks bewegen sich: Tänze, Konfetti, Plopps, Spuren, Seile und Fallschirme laufen auf der Seite des Looks.',
          '- Im Training ausprobieren: Spiel ein Trainingsmatch mit dem, was du anprobiert hast, so oft du willst.',
          '- Online tragen: Angemeldet hast du 3 Online-Versuche, für immer. Trag einen Look, der dir nicht gehört, ein Online-Match lang, und alle sehen ihn.',
          '- Wunschliste: Merk dir bis zu 3 Looks mit ♡. Ein Schleim-Look erscheint auf deiner Heute-Karte, mit dem Schleim, der noch fehlt.',
          '- Ihr Style: Tippe in einem Online-Raum auf das Team eines Spielers, um seine Looks zu sehen und jeden davon anzuprobieren.',
          '- Online gesehen: Looks aus deinen letzten Online-Matches warten auf der ersten Seite des Shops auf dich.',
        ],
      },
      fr: {
        title: 'Essayer, liste d’envies et Son style',
        body: [
          'Vois un look sur ton propre tardi avant de te décider.',
          '- Essayer : touche Essayer dans la boutique. Essaie un chapeau, puis une peau, puis un visage, et ton tardi porte tout, avec le prix total.',
          '- Les looks animés bougent : danses, confettis, explosions, traînées, cordes et parachutes s’animent sur la page du look.',
          '- Essayer à l’entraînement : joue un match d’entraînement avec ce que tu as essayé, autant de fois que tu veux.',
          '- Le porter en ligne : connecté, tu as 3 essais en ligne, pour toujours. Porte un look que tu n’as pas pendant un match en ligne, et tout le monde le voit.',
          '- Liste d’envies : épingle jusqu’à 3 looks avec ♡. Un look en Slime s’affiche sur ta carte Aujourd’hui, avec le Slime qu’il te reste à gagner.',
          '- Son style : dans un salon en ligne, touche l’équipe d’un joueur pour voir ses looks et essayer celui que tu veux.',
          '- Vu en ligne : les looks vus lors de tes derniers matchs en ligne t’attendent sur la première page de la boutique.',
        ],
      },
      ja: {
        title: '試着、ほしいものリスト、あの人のスタイル',
        body: [
          '決める前に、自分のクマムシで見た目を確かめられます。',
          '- 試着：ショップで「試着」をタップ。帽子、スキン、顔と順に試すと、クマムシが全部身につけ、合計の値段も表示されます。',
          '- 動く見た目は動きます：ダンス、紙吹雪、ポップ、軌跡、ロープ、パラシュートが、その見た目のページで動きます。',
          '- 練習で試す：試着した見た目で練習試合を何度でもできます。',
          '- オンラインで着る：サインインすると、オンラインで3回まで試せます（回数は増えません）。持っていない見た目を1試合だけ身につけられ、みんなに見えます。',
          '- ほしいものリスト：♡で3つまでピン留め。スライムの見た目は「今日」カードに、あとどれだけスライムが必要か表示されます。',
          '- あの人のスタイル：オンラインのルームでプレイヤーのチームをタップすると、その見た目を見て試着できます。',
          '- オンラインで見かけた：最近のオンライン試合で見かけた見た目が、ショップの最初のページで待っています。',
        ],
      },
    },
  },
  {
    id: '2026-12-09-shop-phones',
    date: '2026-12-09',
    kind: 'update',
    text: {
      en: {
        title: 'An easier Shop on phones, and Free stuff',
        body: [
          'The Shop on phones is now a few big taps instead of one long list.',
          '- Five groups to start from: Your tardi, Your shots, Show off, Your world and Weapons.',
          '- Filters: hide what you already own, or show only what you can afford, coin looks or Slime looks.',
          '- Tap a look to see it big on its own page, and step through the rest with the arrows.',
          '- New Free stuff page (on every screen): every way to get coins and looks without paying, and how close you are.',
          '- Follow TardiGeddon: links to our YouTube, Discord, TikTok and more, in Free stuff, Settings and News.',
        ],
      },
      es: {
        title: 'Una tienda más fácil en el móvil, y la sección Gratis',
        body: [
          'En el móvil, la tienda ahora son unos pocos toques grandes en vez de una lista larga.',
          '- Cinco grupos para empezar: Tu tardi, Tus disparos, Para presumir, Tu mundo y Armas.',
          '- Filtros: oculta lo que ya tienes, o muestra solo lo que puedes pagar, los aspectos de monedas o los de Baba.',
          '- Toca un aspecto para verlo en grande en su propia página y pasa al siguiente con las flechas.',
          '- Nueva página Gratis (en todas las pantallas): todas las formas de conseguir monedas y aspectos sin pagar, y cuánto te falta.',
          '- Sigue a TardiGeddon: enlaces a nuestro YouTube, Discord, TikTok y más, en Gratis, Ajustes y Noticias.',
        ],
      },
      'pt-BR': {
        title: 'Uma loja mais fácil no celular, e a seção Grátis',
        body: [
          'No celular, a loja agora são poucos toques grandes em vez de uma lista comprida.',
          '- Cinco grupos para começar: Seu tardi, Seus tiros, Para exibir, Seu mundo e Armas.',
          '- Filtros: esconda o que você já tem, ou mostre só o que dá para comprar, os visuais de moedas ou os de Gosma.',
          '- Toque num visual para vê-lo grande na própria página e passe para os outros com as setas.',
          '- Nova página Grátis (em todas as telas): todas as formas de ganhar moedas e visuais sem pagar, e quanto falta.',
          '- Siga o TardiGeddon: links para nosso YouTube, Discord, TikTok e mais, em Grátis, Ajustes e Novidades.',
        ],
      },
      de: {
        title: 'Ein einfacherer Shop am Handy, und Gratis',
        body: [
          'Am Handy ist der Shop jetzt ein paar große Tipps statt einer langen Liste.',
          '- Fünf Gruppen zum Start: Dein Tardi, Deine Schüsse, Angeben, Deine Welt und Waffen.',
          '- Filter: Blende aus, was dir schon gehört, oder zeig nur, was du dir leisten kannst, Münz-Looks oder Schleim-Looks.',
          '- Tippe auf einen Look, um ihn groß auf einer eigenen Seite zu sehen, und blättere mit den Pfeilen weiter.',
          '- Neue Seite Gratis (auf jedem Bildschirm): alle Wege zu Münzen und Looks ohne Bezahlen, und wie nah du dran bist.',
          '- Folge TardiGeddon: Links zu unserem YouTube, Discord, TikTok und mehr, unter Gratis, Einstellungen und Neuigkeiten.',
        ],
      },
      fr: {
        title: 'Une boutique plus simple sur téléphone, et Gratuit',
        body: [
          'Sur téléphone, la boutique, c’est maintenant quelques grands boutons au lieu d’une longue liste.',
          '- Cinq groupes pour commencer : Ton tardi, Tes tirs, Pour frimer, Ton monde et Armes.',
          '- Des filtres : cache ce que tu as déjà, ou n’affiche que ce qui est dans tes moyens, les looks en pièces ou en Slime.',
          '- Touche un look pour le voir en grand sur sa propre page, et passe aux autres avec les flèches.',
          '- Nouvelle page Gratuit (sur tous les écrans) : toutes les façons d’obtenir des pièces et des looks sans payer, et où tu en es.',
          '- Suivre TardiGeddon : des liens vers notre YouTube, Discord, TikTok et plus, dans Gratuit, Paramètres et Actus.',
        ],
      },
      ja: {
        title: 'スマホで使いやすくなったショップと「無料」',
        body: [
          'スマホのショップが、長いリストではなく大きなボタンを数回タップするだけになりました。',
          '- 5つのグループから選べます：クマムシ、ショット、見せびらかす、ワールド、武器。',
          '- 絞り込み：持っているものを隠したり、買えるもの・コインの見た目・スライムの見た目だけを表示したりできます。',
          '- 見た目をタップすると専用ページで大きく表示。矢印でほかの見た目も見られます。',
          '- 新しい「無料」ページ（どの画面でも）：お金を払わずにコインや見た目を手に入れる方法と、あとどれくらいかがわかります。',
          '- TardiGeddonをフォロー：YouTube、Discord、TikTokなどへのリンクを「無料」、設定、お知らせに追加しました。',
        ],
      },
    },
  },
  {
    id: '2026-12-09-new-icon',
    date: '2026-12-09',
    kind: 'update',
    text: {
      en: { title: 'A new app icon', body: ['TardiGeddon has a new icon: a tardigrade peeking up at you, very surprised to be on your home screen. You’ll see it on phones, tablets and the browser tab, and on the loading screen.'] },
      es: { title: 'Un icono nuevo', body: ['TardiGeddon tiene un icono nuevo: un tardígrado que te mira desde abajo, muy sorprendido de estar en tu pantalla de inicio. Lo verás en móviles, tabletas, la pestaña del navegador y la pantalla de carga.'] },
      'pt-BR': { title: 'Um ícone novo', body: ['O TardiGeddon tem um ícone novo: um tardígrado espiando você de baixo, muito surpreso de estar na sua tela inicial. Você vai vê-lo em celulares, tablets, na aba do navegador e na tela de carregamento.'] },
      de: { title: 'Ein neues App-Symbol', body: ['TardiGeddon hat ein neues Symbol: ein Bärtierchen, das zu dir hochschaut, ganz überrascht, auf deinem Startbildschirm zu sein. Du siehst es auf Handys, Tablets, im Browser-Tab und beim Laden.'] },
      fr: { title: 'Une nouvelle icône', body: ['TardiGeddon a une nouvelle icône : un tardigrade qui te regarde d’en bas, tout surpris d’être sur ton écran d’accueil. Tu la verras sur téléphone, tablette, dans l’onglet du navigateur et à l’écran de chargement.'] },
      ja: { title: '新しいアプリアイコン', body: ['TardiGeddonのアイコンが新しくなりました。ホーム画面にいることにびっくりして、下からこちらをのぞくクマムシです。スマホ、タブレット、ブラウザのタブ、読み込み画面で見られます。'] },
    },
  },
  {
    id: '2026-12-09-seasons',
    date: '2026-12-09',
    kind: 'update',
    text: {
      en: {
        title: 'Seasonal events: double Slime and a free hat',
        body: [
          'Events now come round by themselves through the year, with three new ones: a Spring egg hunt over the Easter weekend, Lunar New Year, and TardiGeddon’s birthday on 1–3 December.',
          '- Double Slime for every match while an event is on.',
          '- A free hat for each event, yours to keep once you finish a match during it. Event hats are never sold.',
          '- Each event has its own world, and the Daily challenge is played in it.',
          '- During the egg hunt, the hidden eggs turn up far more often.',
          'Every event and its next dates: tardigeddon.com/events. The Winter festival starts on 10 December.',
        ],
      },
      es: {
        title: 'Eventos de temporada: Baba doble y un gorro gratis',
        body: [
          'Los eventos llegan solos a lo largo del año, y hay tres nuevos: una búsqueda de huevos de primavera el fin de semana de Pascua, el Año Nuevo Lunar y el cumpleaños de TardiGeddon del 1 al 3 de diciembre.',
          '- Baba doble en cada partida mientras dura un evento.',
          '- Un gorro gratis por evento, tuyo para siempre al terminar una partida durante él. Los gorros de evento nunca se venden.',
          '- Cada evento tiene su propio mundo, y el desafío diario se juega en él.',
          '- Durante la búsqueda de huevos, los huevos escondidos aparecen mucho más a menudo.',
          'Todos los eventos y sus próximas fechas: tardigeddon.com/events. El Festival de invierno empieza el 10 de diciembre.',
        ],
      },
      'pt-BR': {
        title: 'Eventos sazonais: Gosma em dobro e um chapéu grátis',
        body: [
          'Os eventos agora chegam sozinhos ao longo do ano, com três novos: uma caça aos ovos de primavera no fim de semana da Páscoa, o Ano Novo Lunar e o aniversário do TardiGeddon de 1 a 3 de dezembro.',
          '- Gosma em dobro em toda partida enquanto um evento estiver rolando.',
          '- Um chapéu grátis por evento, seu para sempre ao terminar uma partida durante ele. Chapéus de evento nunca são vendidos.',
          '- Cada evento tem seu próprio mundo, e o desafio diário é jogado nele.',
          '- Durante a caça aos ovos, os ovos escondidos aparecem com muito mais frequência.',
          'Todos os eventos e as próximas datas: tardigeddon.com/events. O Festival de inverno começa em 10 de dezembro.',
        ],
      },
      de: {
        title: 'Saison-Events: doppelter Schleim und ein Gratis-Hut',
        body: [
          'Events kommen jetzt von selbst übers Jahr, dazu drei neue: eine Frühlings-Eiersuche am Osterwochenende, das Mondneujahr und TardiGeddons Geburtstag vom 1. bis 3. Dezember.',
          '- Doppelter Schleim für jedes Match, solange ein Event läuft.',
          '- Ein Gratis-Hut pro Event, der dir gehört, sobald du währenddessen ein Match beendest. Event-Hüte werden nie verkauft.',
          '- Jedes Event hat seine eigene Welt, und die tägliche Herausforderung wird darin gespielt.',
          '- Während der Eiersuche tauchen die versteckten Eier viel öfter auf.',
          'Alle Events und ihre nächsten Termine: tardigeddon.com/events. Das Winterfest beginnt am 10. Dezember.',
        ],
      },
      fr: {
        title: 'Événements de saison : Slime doublé et un chapeau offert',
        body: [
          'Les événements reviennent maintenant tout seuls au fil de l’année, avec trois nouveaux : une chasse aux œufs du printemps le week-end de Pâques, le Nouvel An lunaire et l’anniversaire de TardiGeddon du 1er au 3 décembre.',
          '- Slime doublé à chaque partie pendant un événement.',
          '- Un chapeau offert par événement, à toi pour de bon dès que tu finis une partie pendant celui-ci. Les chapeaux d’événement ne sont jamais vendus.',
          '- Chaque événement a son propre monde, et le défi du jour s’y joue.',
          '- Pendant la chasse aux œufs, les œufs cachés apparaissent bien plus souvent.',
          'Tous les événements et leurs prochaines dates : tardigeddon.com/events. La Fête d’hiver commence le 10 décembre.',
        ],
      },
      ja: {
        title: '季節イベント：スライム2倍と無料の帽子',
        body: [
          'イベントが1年を通して自動で始まるようになりました。新イベントは3つ：イースターの週末の「春のエッグハント」、旧正月、そして12月1〜3日のTardiGeddonの誕生日です。',
          '- イベント中はどのマッチでもスライムが2倍。',
          '- イベントごとに無料の帽子。イベント中にマッチを最後まで遊べば、ずっとあなたのもの。イベントの帽子は販売しません。',
          '- イベントごとに専用のワールドがあり、デイリーチャレンジもそのワールドで遊べます。',
          '- エッグハント中は、隠れた卵がずっと見つかりやすくなります。',
          'すべてのイベントと次の日程：tardigeddon.com/events。冬祭りは12月10日から始まります。',
        ],
      },
    },
  },
  {
    id: '2026-12-09-map-rotation',
    date: '2026-12-09',
    kind: 'update',
    text: {
      en: {
        title: 'Four new maps, and a map of the week',
        body: [
          'Four new kinds of map: Volcano (one great mountain with a crater on top), Terraces (flat steps up to a high plateau), Bridges (rock pillars joined by thin bridges you can blow up) and Crater (a wide bowl between two high rims).',
          '- Map of the week: a featured map that changes every Monday. It comes up more often and is the Daily challenge map all week. See it in the lobby.',
          '- No more repeats: with the map on Surprise me, you get every map before any comes back, and never the same one twice in a row. Online too.',
        ],
      },
      es: {
        title: 'Cuatro mapas nuevos y un mapa de la semana',
        body: [
          'Cuatro tipos de mapa nuevos: Volcán (una gran montaña con un cráter en la cima), Terrazas (escalones planos hasta una meseta alta), Puentes (pilares de roca unidos por puentes finos que puedes volar) y Cráter (un cuenco ancho entre dos bordes altos).',
          '- Mapa de la semana: un mapa destacado que cambia cada lunes. Sale más a menudo y es el mapa del desafío diario toda la semana. Lo verás en el vestíbulo.',
          '- Sin repeticiones: con el mapa en Sorpréndeme, te tocan todos los mapas antes de que vuelva ninguno, y nunca el mismo dos veces seguidas. También en línea.',
        ],
      },
      'pt-BR': {
        title: 'Quatro mapas novos e um mapa da semana',
        body: [
          'Quatro tipos de mapa novos: Vulcão (uma grande montanha com uma cratera no topo), Terraços (degraus planos até um planalto alto), Pontes (pilares de rocha ligados por pontes finas que você pode explodir) e Cratera (uma bacia larga entre duas bordas altas).',
          '- Mapa da semana: um mapa em destaque que muda toda segunda-feira. Ele aparece mais e é o mapa do desafio diário a semana toda. Veja no saguão.',
          '- Sem repetições: com o mapa em Surpreenda-me, você joga todos os mapas antes de algum voltar, e nunca o mesmo duas vezes seguidas. Online também.',
        ],
      },
      de: {
        title: 'Vier neue Karten und eine Karte der Woche',
        body: [
          'Vier neue Kartenarten: Vulkan (ein großer Berg mit Krater oben), Terrassen (flache Stufen bis zu einem hohen Plateau), Brücken (Felssäulen, verbunden durch dünne Brücken, die du sprengen kannst) und Krater (eine weite Schüssel zwischen zwei hohen Rändern).',
          '- Karte der Woche: eine besondere Karte, die jeden Montag wechselt. Sie kommt öfter dran und ist die ganze Woche die Karte der täglichen Herausforderung. Du siehst sie in der Lobby.',
          '- Keine Wiederholungen mehr: Steht die Karte auf Überrasch mich, kommt jede Karte dran, bevor eine wiederkommt, und nie zweimal hintereinander dieselbe. Auch online.',
        ],
      },
      fr: {
        title: 'Quatre nouvelles cartes et une carte de la semaine',
        body: [
          'Quatre nouveaux types de carte : Volcan (une grande montagne avec un cratère au sommet), Terrasses (des marches plates jusqu’à un haut plateau), Ponts (des piliers de roche reliés par de fins ponts que tu peux faire sauter) et Cratère (une large cuvette entre deux hauts rebords).',
          '- Carte de la semaine : une carte mise en avant qui change chaque lundi. Elle revient plus souvent et c’est la carte du défi du jour toute la semaine. Elle s’affiche dans le salon.',
          '- Fini les répétitions : avec la carte sur Surprends-moi, tu joues toutes les cartes avant qu’une ne revienne, et jamais la même deux fois de suite. En ligne aussi.',
        ],
      },
      ja: {
        title: '新マップ4つと今週のマップ',
        body: [
          '新しいマップが4種類：火山（頂上に火口がある大きな山）、段々畑（高い台地へ登る平らな段々）、橋（細い橋でつながった岩の柱。橋は爆破できます）、クレーター（高い縁にはさまれた広いくぼ地）。',
          '- 今週のマップ：毎週月曜日に変わる注目のマップ。よく出てきて、1週間ずっとデイリーチャレンジのマップになります。ロビーで確認できます。',
          '- 連続なし：マップを「おまかせ」にすると、全部のマップが一巡するまで同じマップは出ず、2回続けて同じマップにもなりません。オンラインも同じです。',
        ],
      },
    },
  },
  {
    id: '2026-12-09-drag-arc',
    date: '2026-12-09',
    kind: 'update',
    text: {
      en: {
        title: 'Drag aiming shows the real curve',
        body: [
          'Dragging to aim a thrown weapon now draws the curve it will really fly, not a straight line to your finger.',
          '- "Aim and fire" fixed: the throw now waits for you to let go, at the power your finger shows, instead of going off early by itself.',
          '- Drag across your tardigrade mid-throw and it turns round to face the way you are aiming.',
        ],
      },
      es: {
        title: 'Apuntar arrastrando muestra la curva real',
        body: [
          'Al arrastrar para apuntar un arma arrojadiza, ahora se dibuja la curva que hará de verdad, no una línea recta hasta tu dedo.',
          '- «Apuntar y disparar» arreglado: el lanzamiento espera a que sueltes, con la potencia que marca tu dedo, en vez de salir solo antes de tiempo.',
          '- Si arrastras al otro lado de tu tardígrado a mitad del lanzamiento, se da la vuelta hacia donde apuntas.',
        ],
      },
      'pt-BR': {
        title: 'Mirar arrastando mostra a curva real',
        body: [
          'Ao arrastar para mirar uma arma de arremesso, agora aparece a curva que ela vai fazer de verdade, não uma linha reta até o seu dedo.',
          '- "Mirar e atirar" corrigido: o arremesso espera você soltar, com a força que o seu dedo mostra, em vez de sair sozinho antes da hora.',
          '- Arraste para o outro lado do seu tardígrado no meio do arremesso e ele se vira para onde você está mirando.',
        ],
      },
      de: {
        title: 'Zielen per Ziehen zeigt die echte Flugkurve',
        body: [
          'Wenn du eine Wurfwaffe per Ziehen zielst, siehst du jetzt die Kurve, die sie wirklich fliegt, statt einer geraden Linie zu deinem Finger.',
          '- „Zielen und feuern“ repariert: Der Wurf wartet jetzt, bis du loslässt, mit der Kraft, die dein Finger anzeigt, statt vorher von selbst loszugehen.',
          '- Ziehst du mitten im Wurf auf die andere Seite deines Bärtierchens, dreht es sich in deine Zielrichtung.',
        ],
      },
      fr: {
        title: 'Viser en glissant montre la vraie courbe',
        body: [
          'Quand tu vises une arme de lancer en glissant, la courbe qu’elle suivra vraiment s’affiche, et plus une ligne droite jusqu’à ton doigt.',
          '- « Viser et tirer » corrigé : le lancer attend que tu relâches, avec la puissance qu’indique ton doigt, au lieu de partir tout seul trop tôt.',
          '- Glisse de l’autre côté de ton tardigrade en plein lancer et il se retourne vers là où tu vises.',
        ],
      },
      ja: {
        title: 'ドラッグで狙うと本当の軌道が見える',
        body: [
          '投げる武器をドラッグで狙うと、指までの直線ではなく、実際に飛ぶ曲線が表示されるようになりました。',
          '- 「狙って撃つ」を修正：先に勝手に飛んでいかず、指を離したときに、指が示すパワーで投げます。',
          '- 投げる途中でクマムシの反対側へドラッグすると、狙う向きへ振り向きます。',
        ],
      },
    },
  },
  {
    id: '2026-12-09-gold-sets',
    date: '2026-12-09',
    kind: 'update',
    text: {
      en: {
        title: 'Gold hats and team sets',
        body: [
          'Love your hat? Upgrade it: ten hats now come in gold, with sparkles that twinkle in matches. Own the plain hat first, then find its gold version right after it in the Shop.',
          '- Gold: wizard, pirate, Viking, cowboy, ninja, knight, witch, unicorn, space helmet and dragon.',
          '- Five team sets: a whole team look, hat to confetti, for about 20% less than the parts: Party Animal, Haunted, Too Cool, Back to Nature and Champion. Already own some? You only pay for the rest.',
        ],
      },
      es: {
        title: 'Sombreros dorados y sets de equipo',
        body: [
          '¿Te encanta tu sombrero? Mejóralo: diez sombreros tienen ahora versión dorada, con destellos que brillan en las partidas. Consigue antes el sombrero normal y encontrarás su versión dorada justo después en la Tienda.',
          '- Dorados: mago, pirata, vikingo, vaquero, ninja, caballero, bruja, unicornio, casco espacial y dragón.',
          '- Cinco sets de equipo: el look completo, del sombrero al confeti, por un 20% menos que las piezas: Fiestero, Embrujado, Superguay, Vuelta a la naturaleza y Campeón. ¿Ya tienes alguna pieza? Solo pagas el resto.',
        ],
      },
      'pt-BR': {
        title: 'Chapéus dourados e conjuntos de time',
        body: [
          'Ama seu chapéu? Faça um upgrade: dez chapéus agora têm versão dourada, com brilhos que piscam nas partidas. Tenha o chapéu normal primeiro e encontre a versão dourada logo depois dele na Loja.',
          '- Dourados: mago, pirata, viking, caubói, ninja, cavaleiro, bruxa, unicórnio, capacete espacial e dragão.',
          '- Cinco conjuntos de time: o visual completo, do chapéu ao confete, por cerca de 20% menos que as peças: Festeiro, Assombrado, Descolado, De volta à natureza e Campeão. Já tem algumas? Você só paga o resto.',
        ],
      },
      de: {
        title: 'Goldene Hüte und Team-Sets',
        body: [
          'Du liebst deinen Hut? Rüste ihn auf: Zehn Hüte gibt es jetzt in Gold, mit Funkeln, das im Match glitzert. Hol dir zuerst den normalen Hut, dann findest du seine goldene Version direkt dahinter im Shop.',
          '- Gold: Zauberer, Pirat, Wikinger, Cowboy, Ninja, Ritter, Hexe, Einhorn, Raumhelm und Drache.',
          '- Fünf Team-Sets: ein ganzer Team-Look vom Hut bis zum Konfetti, rund 20 % günstiger als die Einzelteile: Partytier, Spuk, Supercool, Zurück zur Natur und Champion. Schon ein paar Teile? Du zahlst nur den Rest.',
        ],
      },
      fr: {
        title: 'Chapeaux dorés et sets d’équipe',
        body: [
          'Tu adores ton chapeau ? Améliore-le : dix chapeaux existent maintenant en or, avec des paillettes qui scintillent en partie. Prends d’abord le chapeau normal, puis trouve sa version dorée juste après dans la Boutique.',
          '- En or : magicien, pirate, viking, cow-boy, ninja, chevalier, sorcière, licorne, casque spatial et dragon.',
          '- Cinq sets d’équipe : un look complet, du chapeau aux confettis, pour environ 20 % de moins que les pièces : Fêtard, Hanté, Trop cool, Retour à la nature et Champion. Tu en as déjà une partie ? Tu ne paies que le reste.',
        ],
      },
      ja: {
        title: '金の帽子とチームセット',
        body: [
          'お気に入りの帽子をアップグレード：10種類の帽子に金バージョンが登場。試合中にキラッと光ります。先に通常の帽子を手に入れると、ショップでそのすぐ後に金バージョンが並びます。',
          '- 金：魔法使い・海賊・バイキング・カウボーイ・忍者・騎士・魔女・ユニコーン・宇宙ヘルメット・ドラゴン。',
          '- チームセット5種：帽子から紙吹雪までチームまるごと、単品より約20%お得：パーティー好き・おばけ・クールすぎ・自然に帰ろう・チャンピオン。一部を持っていれば、残りの分だけ払えばOK。',
        ],
      },
    },
  },
  {
    id: '2026-12-09-hud-themes',
    date: '2026-12-09',
    kind: 'update',
    text: {
      en: {
        title: 'Button themes',
        body: [
          'Give your own match buttons, bars and panels a new look: 🏞️ in the lobby → 🎛️ Buttons, or the Shop.',
          '- Paper is free; Moss is earned with Slime; Deep sea, Midnight, Candy, Arcade and Gold are for coins.',
          '- Only you see them, like your music and sounds. The timer keeps the colour of whose turn it is.',
        ],
      },
      es: {
        title: 'Temas de botones',
        body: [
          'Dale un nuevo look a tus botones, barras y paneles en las partidas: 🏞️ en la sala → 🎛️ Botones, o en la Tienda.',
          '- Papel es gratis; Musgo se gana con Slime; Mar profundo, Medianoche, Caramelo, Arcade y Oro son con monedas.',
          '- Solo los ves tú, como tu música y tus sonidos. El reloj mantiene el color de quien tiene el turno.',
        ],
      },
      'pt-BR': {
        title: 'Temas de botões',
        body: [
          'Dê um novo visual aos seus botões, barras e painéis nas partidas: 🏞️ no lobby → 🎛️ Botões, ou na Loja.',
          '- Papel é grátis; Musgo se ganha com Slime; Mar profundo, Meia-noite, Doce, Fliperama e Ouro são com moedas.',
          '- Só você vê, como sua música e seus sons. O relógio continua com a cor de quem está na vez.',
        ],
      },
      de: {
        title: 'Knopf-Designs',
        body: [
          'Gib deinen eigenen Knöpfen, Leisten und Feldern im Match einen neuen Look: 🏞️ in der Lobby → 🎛️ Knöpfe, oder im Shop.',
          '- Papier ist gratis; Moos gibt es für Slime; Tiefsee, Mitternacht, Bonbon, Arcade und Gold gibt es für Münzen.',
          '- Nur du siehst sie, wie deine Musik und Sounds. Die Uhr behält die Farbe des Teams, das dran ist.',
        ],
      },
      fr: {
        title: 'Thèmes de boutons',
        body: [
          'Donne un nouveau look à tes boutons, barres et panneaux en partie : 🏞️ dans le salon → 🎛️ Boutons, ou dans la Boutique.',
          '- Papier est gratuit ; Mousse se gagne avec du Slime ; Grands fonds, Minuit, Bonbon, Arcade et Or sont contre des pièces.',
          '- Toi seul les vois, comme ta musique et tes sons. Le chrono garde la couleur de l’équipe qui joue.',
        ],
      },
      ja: {
        title: 'ボタンのテーマ',
        body: [
          '試合中の自分のボタン・バー・パネルを新しい見た目に。ロビーの🏞️ →「🎛️ ボタン」か、ショップで。',
          '- ペーパーは無料、コケはスライムで、深海・真夜中・キャンディ・アーケード・ゴールドはコインで。',
          '- 音楽や効果音と同じく、自分にしか見えません。タイマーは手番のチームの色のままです。',
        ],
      },
    },
  },
  {
    id: '2026-12-09-medals-emotes',
    date: '2026-12-09',
    kind: 'update',
    text: {
      en: {
        title: 'Emotes and medal frames',
        body: [
          'Tap 😀 at the top of the screen in a match to pop an emote over one of your tardigrades. Everyone sees it, online too.',
          '- Emotes: 👍 Nice! and 😂 Ha ha! are free; 👋 Hello! is earned with Slime; GG!, Noooo!, Respect., On fire!, Mind blown! and a spinning Bow down! crown are for coins.',
          '- Only the ones in the list, never typed words, and one every few seconds. You never see emotes from players you’ve blocked.',
          '- Medal frames dress up your medal cards and the big own-goal splash: the Plain badge is free; the Postage stamp is earned with Slime; Gold rim, Sticker, Comic pow and Neon badge are for coins. Pick one in ✎ Customise team.',
        ],
      },
      es: {
        title: 'Emotes y marcos de medallas',
        body: [
          'En una partida, toca 😀 arriba en la pantalla para mostrar un emote sobre uno de tus tardígrados. Todos lo ven, también online.',
          '- Emotes: 👍 ¡Bien! y 😂 ¡Ja, ja! son gratis; 👋 ¡Hola! se gana con Slime; ¡GG!, ¡Noooo!, Respeto., ¡Imparable!, ¡Alucinante! y una corona giratoria ¡Inclinaos! son con monedas.',
          '- Solo los de la lista, nunca palabras escritas, y uno cada pocos segundos. Nunca ves los emotes de jugadores que has bloqueado.',
          '- Los marcos de medallas visten tus tarjetas de medallas y el gran aviso de autogol: la Insignia sencilla es gratis; el Sello postal se gana con Slime; Borde dorado, Pegatina, Pum de cómic e Insignia de neón son con monedas. Elige uno en ✎ Personalizar equipo.',
        ],
      },
      'pt-BR': {
        title: 'Emotes e molduras de medalhas',
        body: [
          'Numa partida, toque em 😀 no topo da tela para mostrar um emote sobre um dos seus tardígrados. Todos veem, online também.',
          '- Emotes: 👍 Boa! e 😂 Ha ha! são grátis; 👋 Olá! se ganha com Slime; GG!, Nãããão!, Respeito., Pegando fogo!, Que loucura! e uma coroa girando Curvem-se! são com moedas.',
          '- Só os da lista, nunca palavras digitadas, e um a cada poucos segundos. Você nunca vê emotes de jogadores que bloqueou.',
          '- As molduras de medalhas enfeitam seus cartões de medalha e o grande aviso de gol contra: o Emblema simples é grátis; o Selo postal se ganha com Slime; Borda dourada, Adesivo, Pow de quadrinhos e Emblema neon são com moedas. Escolha em ✎ Personalizar time.',
        ],
      },
      de: {
        title: 'Emotes und Medaillenrahmen',
        body: [
          'Tippe im Match oben auf 😀, um ein Emote über einem deiner Bärtierchen erscheinen zu lassen. Alle sehen es, auch online.',
          '- Emotes: 👍 Super! und 😂 Haha! sind gratis; 👋 Hallo! gibt es für Slime; GG!, Neiiin!, Respekt., Läuft heiß!, Wahnsinn! und eine sich drehende Verbeugt euch!-Krone gibt es für Münzen.',
          '- Nur die aus der Liste, nie getippte Wörter, und eins alle paar Sekunden. Emotes von Spielern, die du blockiert hast, siehst du nie.',
          '- Medaillenrahmen schmücken deine Medaillenkarten und den großen Eigentor-Moment: Das Schlichte Abzeichen ist gratis; die Briefmarke gibt es für Slime; Goldrand, Sticker, Comic-Pow und Neon-Abzeichen gibt es für Münzen. Wähle einen unter ✎ Team anpassen.',
        ],
      },
      fr: {
        title: 'Émotes et cadres de médailles',
        body: [
          'En partie, touche 😀 en haut de l’écran pour faire apparaître une émote au-dessus d’un de tes tardigrades. Tout le monde la voit, en ligne aussi.',
          '- Émotes : 👍 Bien joué ! et 😂 Ha ha ! sont gratuites ; 👋 Coucou ! se gagne avec du Slime ; GG !, Nooon !, Respect., En feu !, Hallucinant ! et une couronne qui tourne Inclinez-vous ! sont contre des pièces.',
          '- Seulement celles de la liste, jamais de mots tapés, et une toutes les quelques secondes. Tu ne vois jamais les émotes des joueurs que tu as bloqués.',
          '- Les cadres de médailles habillent tes cartes de médailles et le grand moment du but contre son camp : le Badge simple est gratuit ; le Timbre-poste se gagne avec du Slime ; Bord doré, Autocollant, Pow de BD et Badge néon sont contre des pièces. Choisis-en un dans ✎ Personnaliser l’équipe.',
        ],
      },
      ja: {
        title: 'エモートとメダルの枠',
        body: [
          '試合中、画面上の😀をタップすると、自分のクマムシの上にエモートが出ます。オンラインでも全員に見えます。',
          '- エモート：👍 ナイス！と😂 あはは！は無料、👋 やあ！はスライムで、GG！・いやぁぁ！・リスペクト。・絶好調！・頭爆発！・回る王冠のひれ伏せ！はコインで。',
          '- リストにあるものだけで、文字の入力はできません。数秒に1回まで。ブロックしたプレイヤーのエモートは表示されません。',
          '- メダルの枠はメダルカードと大きなオウンゴール演出を飾ります：シンプルなバッジは無料、切手はスライムで、金のふち・ステッカー・マンガのドカーン・ネオンバッジはコインで。「✎ チームをカスタマイズ」で選べます。',
        ],
      },
    },
  },
  {
    id: '2026-12-09-trails-tags',
    date: '2026-12-09',
    kind: 'update',
    text: {
      en: {
        title: 'Shot trails and name tags',
        body: [
          'Two more team looks, in ✎ Customise team and the Shop.',
          '- Shot trails: Team dots are free; the Bubble trail is earned with Slime; Sparkles, Heart trail, Music notes, Rainbow trail and Comet are for coins.',
          '- Name tags: Plain is free; the Speech bubble is earned with Slime; Wooden sign, Ribbon, Neon and Gold plate are for coins.',
          '- Everyone in the match sees them, online too. Looks only: every shot flies exactly the same.',
        ],
      },
      es: {
        title: 'Estelas de disparo y etiquetas de nombre',
        body: [
          'Dos looks más para tu equipo, en ✎ Personalizar equipo y en la Tienda.',
          '- Estelas: los Puntos del equipo son gratis; la Estela de burbujas se gana con Slime; Destellos, Estela de corazones, Notas musicales, Estela arcoíris y Cometa son con monedas.',
          '- Etiquetas de nombre: Liso es gratis; el Bocadillo se gana con Slime; Cartel de madera, Cinta, Neón y Placa de oro son con monedas.',
          '- Todos en la partida los ven, también online. Solo son looks: todos los disparos vuelan exactamente igual.',
        ],
      },
      'pt-BR': {
        title: 'Rastros de tiro e etiquetas de nome',
        body: [
          'Mais dois visuais para o seu time, em ✎ Personalizar time e na Loja.',
          '- Rastros: os Pontos da equipe são grátis; o Rastro de bolhas se ganha com Slime; Brilhos, Rastro de corações, Notas musicais, Rastro arco-íris e Cometa são com moedas.',
          '- Etiquetas de nome: Liso é grátis; o Balão de fala se ganha com Slime; Placa de madeira, Faixa, Neon e Placa de ouro são com moedas.',
          '- Todos na partida veem, online também. São só visuais: todo tiro voa exatamente igual.',
        ],
      },
      de: {
        title: 'Schussspuren und Namensschilder',
        body: [
          'Zwei weitere Team-Looks, unter ✎ Team anpassen und im Shop.',
          '- Schussspuren: Teampunkte sind gratis; die Blasenspur gibt es für Slime; Glitzer, Herzchenspur, Musiknoten, Regenbogenspur und Komet gibt es für Münzen.',
          '- Namensschilder: Schlicht ist gratis; die Sprechblase gibt es für Slime; Holzschild, Band, Neon und Goldschild gibt es für Münzen.',
          '- Alle im Match sehen sie, auch online. Nur Looks: Jeder Schuss fliegt genau gleich.',
        ],
      },
      fr: {
        title: 'Traînées de tir et étiquettes de nom',
        body: [
          'Deux looks de plus pour ton équipe, dans ✎ Personnaliser l’équipe et dans la Boutique.',
          '- Traînées : les Points d’équipe sont gratuits ; la Traînée de bulles se gagne avec du Slime ; Paillettes, Traînée de cœurs, Notes de musique, Traînée arc-en-ciel et Comète sont contre des pièces.',
          '- Étiquettes de nom : Uni est gratuit ; la Bulle de BD se gagne avec du Slime ; Panneau en bois, Ruban, Néon et Plaque dorée sont contre des pièces.',
          '- Tout le monde dans la partie les voit, en ligne aussi. Ce ne sont que des looks : tous les tirs volent exactement pareil.',
        ],
      },
      ja: {
        title: '弾の軌跡とネームタグ',
        body: [
          'チームの見た目がさらに2つ。「✎ チームをカスタマイズ」とショップで。',
          '- 弾の軌跡：チームの点は無料、バブルの軌跡はスライムで、キラキラ・ハートの軌跡・音符・虹の軌跡・ほうき星はコインで。',
          '- ネームタグ：無地は無料、ふきだしはスライムで、木の看板・リボン・ネオン・金のプレートはコインで。',
          '- 試合の全員に見えます（オンラインでも）。見た目だけで、弾の飛び方はまったく同じです。',
        ],
      },
    },
  },
  {
    id: '2026-12-09-chutes-ropes',
    date: '2026-12-09',
    kind: 'update',
    text: {
      en: {
        title: 'Parachutes and ropes',
        body: [
          'Your tools can have a look of their own now, in ✎ Customise team and the Shop.',
          '- Parachutes: the Leaf is free; the Umbrella (in your team’s colour) is earned with Slime; Dandelion, Balloons, Toadstool and Jellyfish are for coins.',
          '- Ropes: Silk is free; Slime string is earned with Slime; Vine, Liquorice, Rainbow rope and Gold chain are for coins.',
          '- Everyone in the match sees them, online too. Looks only: every parachute falls and every rope swings exactly the same.',
        ],
      },
      es: {
        title: 'Paracaídas y cuerdas',
        body: [
          'Tus herramientas ya pueden tener su propio look, en ✎ Personalizar equipo y en la Tienda.',
          '- Paracaídas: la Hoja es gratis; el Paraguas (del color de tu equipo) se gana con Slime; Diente de león, Globos, Seta venenosa y Medusa son con monedas.',
          '- Cuerdas: la Seda es gratis; el Hilo de Slime se gana con Slime; Liana, Regaliz, Cuerda arcoíris y Cadena de oro son con monedas.',
          '- Todos en la partida los ven, también online. Solo son looks: todos los paracaídas caen y todas las cuerdas se balancean exactamente igual.',
        ],
      },
      'pt-BR': {
        title: 'Paraquedas e cordas',
        body: [
          'Suas ferramentas agora podem ter visual próprio, em ✎ Personalizar time e na Loja.',
          '- Paraquedas: a Folha é grátis; o Guarda-chuva (na cor da sua equipe) se ganha com Slime; Dente-de-leão, Balões, Cogumelo e Água-viva são com moedas.',
          '- Cordas: a Seda é grátis; o Fio de Slime se ganha com Slime; Cipó, Alcaçuz, Corda arco-íris e Corrente de ouro são com moedas.',
          '- Todos na partida veem, online também. São só visuais: todo paraquedas cai e toda corda balança exatamente igual.',
        ],
      },
      de: {
        title: 'Fallschirme und Seile',
        body: [
          'Deine Werkzeuge können jetzt eigene Looks haben, unter ✎ Team anpassen und im Shop.',
          '- Fallschirme: Das Blatt ist gratis; den Regenschirm (in deiner Teamfarbe) gibt es für Slime; Pusteblume, Luftballons, Fliegenpilz und Qualle gibt es für Münzen.',
          '- Seile: Seide ist gratis; den Slime-Faden gibt es für Slime; Ranke, Lakritz, Regenbogenseil und Goldkette gibt es für Münzen.',
          '- Alle im Match sehen sie, auch online. Nur Looks: Jeder Fallschirm fällt und jedes Seil schwingt genau gleich.',
        ],
      },
      fr: {
        title: 'Parachutes et cordes',
        body: [
          'Tes outils peuvent maintenant avoir leur propre look, dans ✎ Personnaliser l’équipe et dans la Boutique.',
          '- Parachutes : la Feuille est gratuite ; le Parapluie (aux couleurs de ton équipe) se gagne avec du Slime ; Pissenlit, Ballons, Champignon et Méduse sont contre des pièces.',
          '- Cordes : la Soie est gratuite ; le Fil de Slime se gagne avec du Slime ; Liane, Réglisse, Corde arc-en-ciel et Chaîne en or sont contre des pièces.',
          '- Tout le monde dans la partie les voit, en ligne aussi. Ce ne sont que des looks : tous les parachutes tombent et toutes les cordes se balancent exactement pareil.',
        ],
      },
      ja: {
        title: 'パラシュートとロープ',
        body: [
          '道具にも自分だけの見た目を。「✎ チームをカスタマイズ」とショップで。',
          '- パラシュート：葉っぱは無料、かさ（チームの色）はスライムで、タンポポ・風船・毒キノコ・クラゲはコインで。',
          '- ロープ：シルクは無料、スライムの糸はスライムで、つる・リコリス・にじのロープ・金のくさりはコインで。',
          '- 試合の全員に見えます（オンラインでも）。見た目だけで、パラシュートの落ち方もロープの揺れ方もまったく同じです。',
        ],
      },
    },
  },
  {
    id: '2026-12-09-confetti-pops',
    date: '2026-12-09',
    kind: 'update',
    text: {
      en: {
        title: 'Victory confetti and last pops',
        body: [
          'Two more looks for your team, in ✎ Customise team and the Shop.',
          '- Victory confetti: what rains over everyone’s screen when your team wins. Confetti is free; Bubbles is earned with Slime; Moss leaves, Shooting stars, Hearts, Rainbow ribbons and Tiny tardis (your own tardigrades, raining down) are for coins.',
          '- Last pops: how your tardigrades go when they’re knocked out. Puff is free; Bubble burst is earned with Slime; Flower burst, Little ghost, Seeing stars and Rainbow pop are for coins.',
          '- Everyone in the match sees them, online too. Looks only.',
        ],
      },
      es: {
        title: 'Confeti de victoria y últimos pops',
        body: [
          'Dos looks más para tu equipo, en ✎ Personalizar equipo y en la Tienda.',
          '- Confeti de victoria: lo que llueve en la pantalla de todos cuando gana tu equipo. El confeti es gratis; Burbujas se gana con Slime; Hojas de musgo, Estrellas fugaces, Corazones, Cintas arcoíris y Tardis diminutos (tus propios tardígrados lloviendo) son con monedas.',
          '- Últimos pops: cómo se despiden tus tardígrados al quedar fuera de combate. Puf es gratis; Estallido de burbujas se gana con Slime; Estallido de flores, Fantasmita, Ver estrellas y Pop arcoíris son con monedas.',
          '- Todos en la partida los ven, también online. Solo son looks.',
        ],
      },
      'pt-BR': {
        title: 'Confete da vitória e últimos pops',
        body: [
          'Mais dois visuais para sua equipe, em ✎ Personalizar time e na Loja.',
          '- Confete da vitória: o que chove na tela de todo mundo quando sua equipe vence. Confete é grátis; Bolhas se ganha com Slime; Folhas de musgo, Estrelas cadentes, Corações, Fitas arco-íris e Tardis minúsculos (seus próprios tardígrados caindo do céu) são com moedas.',
          '- Últimos pops: como seus tardígrados saem quando são nocauteados. Puf é grátis; Estouro de bolhas se ganha com Slime; Estouro de flores, Fantasminha, Vendo estrelas e Pop arco-íris são com moedas.',
          '- Todos na partida veem, online também. São só visuais.',
        ],
      },
      de: {
        title: 'Siegeskonfetti und letzte Plopps',
        body: [
          'Zwei weitere Looks für dein Team, unter ✎ Team anpassen und im Shop.',
          '- Siegeskonfetti: was bei allen über den Bildschirm regnet, wenn dein Team gewinnt. Konfetti ist gratis; Blasen gibt es für Slime; Moosblätter, Sternschnuppen, Herzen, Regenbogenbänder und Winzige Tardis (deine eigenen Bärtierchen, die vom Himmel regnen) gibt es für Münzen.',
          '- Letzte Plopps: wie deine Bärtierchen gehen, wenn sie K.o. sind. Puff ist gratis; Blasenplatzer gibt es für Slime; Blütenregen, Kleines Gespenst, Sterne sehen und Regenbogen-Plopp gibt es für Münzen.',
          '- Alle im Match sehen sie, auch online. Nur Looks.',
        ],
      },
      fr: {
        title: 'Confettis de victoire et derniers pops',
        body: [
          'Deux looks de plus pour ton équipe, dans ✎ Personnaliser l’équipe et dans la Boutique.',
          '- Confettis de victoire : ce qui pleut sur l’écran de tout le monde quand ton équipe gagne. Les confettis sont gratuits ; Bulles se gagne avec du Slime ; Feuilles de mousse, Étoiles filantes, Cœurs, Rubans arc-en-ciel et Mini tardis (tes propres tardigrades qui tombent du ciel) sont contre des pièces.',
          '- Derniers pops : comment tes tardigrades partent quand ils sont K.-O. Pouf est gratuit ; Éclat de bulles se gagne avec du Slime ; Éclat de fleurs, Petit fantôme, Voir des étoiles et Pop arc-en-ciel sont contre des pièces.',
          '- Tout le monde dans la partie les voit, en ligne aussi. Ce ne sont que des looks.',
        ],
      },
      ja: {
        title: '勝利の紙吹雪と最後のポン',
        body: [
          'チームの見た目がさらに2つ、「✎ チームをカスタマイズ」とショップに登場。',
          '- 勝利の紙吹雪：チームが勝った時、みんなの画面に降ってくるもの。紙吹雪は無料、シャボン玉はスライムで、コケの葉っぱ・流れ星・ハート・にじのリボン・ちびクマムシ（自分のクマムシが降ってくる）はコインで。',
          '- 最後のポン：クマムシがノックアウトされた時の退場のしかた。ポフッは無料、シャボン玉パチンはスライムで、花びらパッ・小さなおばけ・目に星・にじのポンはコインで。',
          '- 試合の全員に見えます（オンラインでも）。見た目だけです。',
        ],
      },
    },
  },
  {
    id: '2026-12-09-faces-own-goals',
    date: '2026-12-09',
    kind: 'update',
    ships: '2026-12-08-faces-shop',
    text: {
      en: {
        title: 'New faces and own-goal poses',
        body: [
          'Two new looks for your team, in ✎ Customise team and the Shop.',
          '- Faces: Sleepy (free), Cyclops (for Slime), and Derp, Grumpy, Sparkle and Cool shades (for coins). Each face has its own reactions when aiming, hit, flying and winning.',
          '- Own-goal poses: what fills everyone’s screen when your team hits itself. Can’t look is free; Facepalm, White flag, Hide under a leaf and Wasn’t me are in the Shop.',
          '- Everyone in the match sees them, online too. Looks only: they never change how your team plays.',
        ],
      },
      es: {
        title: 'Nuevas caras y poses de autogol',
        body: [
          'Dos looks nuevos para tu equipo, en ✎ Personalizar equipo y en la Tienda.',
          '- Caras: Dormilón (gratis), Cíclope (con Slime), y Bobo, Gruñón, Brillo y Gafas de sol (con monedas). Cada cara reacciona a su manera al apuntar, al recibir golpes, al volar y al ganar.',
          '- Poses de autogol: lo que llena la pantalla de todos cuando tu equipo se da a sí mismo. No puedo mirar es gratis; Mano en la cara, Bandera blanca, Esconderse bajo una hoja y Yo no fui están en la Tienda.',
          '- Todos en la partida los ven, también online. Solo son looks: nunca cambian cómo juega tu equipo.',
        ],
      },
      'pt-BR': {
        title: 'Novos rostos e poses de gol contra',
        body: [
          'Dois visuais novos para sua equipe, em ✎ Personalizar time e na Loja.',
          '- Rostos: Sonolento (grátis), Ciclope (com Slime), e Lesado, Ranzinza, Brilho e Óculos escuros (com moedas). Cada rosto reage do seu jeito ao mirar, ao ser atingido, ao voar e ao vencer.',
          '- Poses de gol contra: o que enche a tela de todo mundo quando sua equipe acerta a si mesma. Não consigo olhar é grátis; Mão na testa, Bandeira branca, Escondido sob uma folha e Não fui eu estão na Loja.',
          '- Todos na partida veem, online também. São só visuais: nunca mudam como sua equipe joga.',
        ],
      },
      de: {
        title: 'Neue Gesichter und Eigentor-Posen',
        body: [
          'Zwei neue Looks für dein Team, unter ✎ Team anpassen und im Shop.',
          '- Gesichter: Schläfrig (gratis), Zyklop (für Slime) sowie Schielauge, Grummel, Funkel und Coole Sonnenbrille (für Münzen). Jedes Gesicht reagiert auf seine Art beim Zielen, bei Treffern, im Flug und beim Sieg.',
          '- Eigentor-Posen: was bei allen den Bildschirm füllt, wenn dein Team sich selbst trifft. Kann nicht hinsehen ist gratis; Facepalm, Weiße Flagge, Unter einem Blatt verstecken und War ich nicht gibt es im Shop.',
          '- Alle im Match sehen sie, auch online. Nur Looks: Sie ändern nie, wie dein Team spielt.',
        ],
      },
      fr: {
        title: 'Nouveaux visages et poses contre son camp',
        body: [
          'Deux nouveaux looks pour ton équipe, dans ✎ Personnaliser l’équipe et dans la Boutique.',
          '- Visages : Endormi (gratuit), Cyclope (contre du Slime), et Ahuri, Grincheux, Pétillant et Lunettes de soleil (contre des pièces). Chaque visage réagit à sa façon quand il vise, est touché, vole et gagne.',
          '- Poses contre son camp : ce qui remplit l’écran de tout le monde quand ton équipe se touche elle-même. Je regarde pas est gratuit ; Main sur le front, Drapeau blanc, Caché sous une feuille et C’est pas moi sont dans la Boutique.',
          '- Tout le monde dans la partie les voit, en ligne aussi. Ce ne sont que des looks : ils ne changent jamais la façon dont ton équipe joue.',
        ],
      },
      ja: {
        title: '新しい顔とオウンゴールのポーズ',
        body: [
          'チームの新しい見た目が2つ、「✎ チームをカスタマイズ」とショップに登場。',
          '- 顔：ねむたげ（無料）、ひとつ目（スライムで）、ぽかん顔・不機嫌・キラキラ・クールなサングラス（コインで）。どの顔も、ねらう時・当たった時・飛ばされた時・勝った時にそれぞれの表情を見せます。',
          '- オウンゴールのポーズ：自分のチームに当ててしまった時、みんなの画面いっぱいに出るもの。「見てられない」は無料、「頭を抱える」「白旗」「葉っぱに隠れる」「ぼくじゃない」はショップで。',
          '- 試合の全員に見えます（オンラインでも）。見た目だけで、チームの強さは変わりません。',
        ],
      },
    },
  },
  {
    id: '2026-12-08-face-reactions',
    date: '2026-12-08',
    kind: 'update',
    text: {
      en: {
        title: 'Tardigrades with feelings',
        body: [
          'Your tardigrades now react to what happens to them.',
          '- They squint while you aim, see spirals when they’re hit, panic when they’re sent flying and beam when they win. And they blink.',
          '- Winning rains confetti over the whole screen.',
          '- Own goals are now a big moment: a tardigrade hiding its eyes fills the screen, in your team’s own hat and skin, and the culprit looks very embarrassed.',
          '- While shots and tardigrades are flying, the camera zooms out to keep it all in view, then moves in closer for a moment on the hits.',
          '- When a match is won, the camera moves right in on the winners’ victory dance, so everyone gets a good look at it before the results.',
          '- On phones held sideways the view is a little closer, so you can see their faces. Each turn it zooms out just enough to show the nearest enemy. Pinch to zoom yourself, as before.',
          '- Calmer effects (in Settings) leaves out the close-ups and the face pops.',
        ],
      },
      es: {
        title: 'Tardígrados con sentimientos',
        body: [
          'Tus tardígrados ahora reaccionan a lo que les pasa.',
          '- Entrecierran los ojos al apuntar, ven espirales cuando les dan, se asustan cuando salen volando y sonríen cuando ganan. Y parpadean.',
          '- Al ganar, llueve confeti por toda la pantalla.',
          '- Los goles en propia puerta ahora son un gran momento: un tardígrado tapándose los ojos llena la pantalla, con el sombrero y la piel de tu equipo, y el culpable se muere de vergüenza.',
          '- Mientras vuelan disparos y tardígrados, la cámara se aleja para que lo veas todo, y luego se acerca un momento en los golpes.',
          '- Al ganar una partida, la cámara se acerca del todo al baile de victoria de los ganadores, para que todos lo vean bien antes de los resultados.',
          '- En el móvil en horizontal, la vista está un poco más cerca para que veas sus caras. En cada turno se aleja lo justo para mostrar al enemigo más cercano. Pellizca para hacer zoom tú, como antes.',
          '- Efectos más suaves (en Ajustes) quita los acercamientos y los gestos animados.',
        ],
      },
      'pt-BR': {
        title: 'Tardígrados com sentimentos',
        body: [
          'Seus tardígrados agora reagem ao que acontece com eles.',
          '- Eles apertam os olhos enquanto você mira, veem espirais quando são atingidos, entram em pânico quando saem voando e sorriem quando vencem. E piscam.',
          '- Ao vencer, chove confete na tela inteira.',
          '- Gols contra agora são um grande momento: um tardígrado tapando os olhos enche a tela, com o chapéu e a pele do seu time, e o culpado fica morrendo de vergonha.',
          '- Enquanto tiros e tardígrados voam, a câmera se afasta para mostrar tudo, e depois chega mais perto por um instante nos golpes.',
          '- Quando alguém vence, a câmera chega bem perto da dança da vitória dos vencedores, para todo mundo ver direitinho antes dos resultados.',
          '- No celular deitado, a visão fica um pouco mais perto para você ver as caras deles. A cada turno ela se afasta só o bastante para mostrar o inimigo mais próximo. Faça pinça para dar zoom você mesmo, como antes.',
          '- Efeitos mais calmos (em Ajustes) tira as aproximações e as caretas animadas.',
        ],
      },
      de: {
        title: 'Bärtierchen mit Gefühlen',
        body: [
          'Deine Bärtierchen reagieren jetzt auf das, was ihnen passiert.',
          '- Sie kneifen beim Zielen die Augen zusammen, sehen Spiralen, wenn sie getroffen werden, geraten in Panik, wenn sie fliegen, und strahlen, wenn sie gewinnen. Und sie blinzeln.',
          '- Beim Sieg regnet Konfetti über den ganzen Bildschirm.',
          '- Eigentore sind jetzt ein großer Moment: Ein Bärtierchen, das sich die Augen zuhält, füllt den Bildschirm, mit Hut und Skin deines Teams, und der Schuldige schämt sich sichtlich.',
          '- Solange Schüsse und Bärtierchen fliegen, zoomt die Kamera heraus, damit alles im Bild bleibt, und rückt dann bei Treffern kurz näher heran.',
          '- Ist ein Match gewonnen, fährt die Kamera ganz nah an den Siegestanz der Gewinner heran, damit ihn alle vor den Ergebnissen gut sehen.',
          '- Auf quer gehaltenen Handys ist die Ansicht etwas näher, damit du ihre Gesichter siehst. In jedem Zug zoomt sie gerade so weit heraus, dass der nächste Gegner zu sehen ist. Mit zwei Fingern zoomst du wie bisher selbst.',
          '- Ruhigere Effekte (in den Einstellungen) lässt die Nahaufnahmen und das Aufploppen der Gesichter weg.',
        ],
      },
      fr: {
        title: 'Des tardigrades qui ont des émotions',
        body: [
          'Tes tardigrades réagissent maintenant à ce qui leur arrive.',
          '- Ils plissent les yeux quand tu vises, voient des spirales quand ils sont touchés, paniquent quand ils s’envolent et rayonnent quand ils gagnent. Et ils clignent des yeux.',
          '- Quand tu gagnes, des confettis pleuvent sur tout l’écran.',
          '- Les buts contre son camp sont maintenant un grand moment : un tardigrade qui se cache les yeux remplit l’écran, avec le chapeau et le skin de ton équipe, et le coupable meurt de honte.',
          '- Pendant que tirs et tardigrades volent, la caméra recule pour tout garder à l’écran, puis se rapproche un instant sur les coups.',
          '- Quand un match est gagné, la caméra s’approche tout près de la danse de victoire des gagnants, pour que tout le monde la voie bien avant les résultats.',
          '- Sur un téléphone tenu à l’horizontale, la vue est un peu plus proche pour voir leurs têtes. À chaque tour, elle recule juste assez pour montrer l’ennemi le plus proche. Pince pour zoomer toi-même, comme avant.',
          '- Effets plus doux (dans les Paramètres) retire les gros plans et les expressions qui grossissent.',
        ],
      },
      ja: {
        title: '表情ゆたかなクマムシ',
        body: [
          'クマムシが、起きたことに反応するようになりました。',
          '- ねらう時は目を細め、当たると目がぐるぐる、吹き飛ばされるとあわて、勝つとにっこり。まばたきもします。',
          '- 勝つと、画面いっぱいに紙吹雪が降ります。',
          '- オウンゴールは大きな見せ場に：チームの帽子とスキンのまま目をおおうクマムシが画面いっぱいに出て、やらかした本人は真っ赤になって照れます。',
          '- 弾やクマムシが飛んでいる間はカメラが引いて全体を映し、命中の場面では少しだけ寄ります。',
          '- 勝負がつくと、カメラが勝ったチームの勝利のダンスにぐっと寄るので、結果の前にみんなでしっかり見られます。',
          '- スマホを横向きにした時は、表情が見えるよう画面が少し近くなります。各ターンの始めに、いちばん近い敵が見えるところまで引きます。これまでどおりピンチで自由にズームできます。',
          '- 設定の「控えめな演出」では、寄りと表情のポップを省きます。',
        ],
      },
    },
  },
  {
    id: '2026-12-08-faces-shop',
    date: '2027-01-15',
    kind: 'coming',
    stage: 'next',
    text: {
      en: {
        title: 'Faces in the shop',
        body: [
          'A new look to collect: faces, each with its own reactions.',
          '- Sleepy, Sparkle, Derp, Cyclops and more, for coins, like hats and skins.',
          '- Looks only: a face never changes how big your tardigrade is or how it plays.',
        ],
      },
      es: {
        title: 'Caras en la tienda',
        body: [
          'Un nuevo aspecto para coleccionar: caras, cada una con sus propias reacciones.',
          '- Dormilona, Brillos, Despistada, Cíclope y más, con monedas, como los sombreros y las pieles.',
          '- Solo aspecto: una cara nunca cambia el tamaño de tu tardígrado ni cómo juega.',
        ],
      },
      'pt-BR': {
        title: 'Caras na loja',
        body: [
          'Um novo visual para colecionar: caras, cada uma com suas próprias reações.',
          '- Sonolenta, Brilhante, Lesada, Ciclope e mais, com moedas, como os chapéus e as peles.',
          '- Só visual: uma cara nunca muda o tamanho do seu tardígrado nem como ele joga.',
        ],
      },
      de: {
        title: 'Gesichter im Shop',
        body: [
          'Ein neuer Look zum Sammeln: Gesichter, jedes mit eigenen Reaktionen.',
          '- Schläfrig, Glitzer, Schusselig, Zyklop und mehr, für Münzen, wie Hüte und Skins.',
          '- Nur Optik: Ein Gesicht ändert nie, wie groß dein Bärtierchen ist oder wie es spielt.',
        ],
      },
      fr: {
        title: 'Des têtes dans la boutique',
        body: [
          'Un nouveau look à collectionner : des têtes, chacune avec ses propres réactions.',
          '- Endormi, Paillettes, Ahuri, Cyclope et d’autres, avec des pièces, comme les chapeaux et les skins.',
          '- Juste l’apparence : une tête ne change jamais la taille de ton tardigrade ni sa façon de jouer.',
        ],
      },
      ja: {
        title: 'ショップに「顔」',
        body: [
          '新しく集められる見た目：顔。それぞれに専用のリアクションがあります。',
          '- ねむそう、キラキラ、ぽけー、ひとつ目など。帽子やスキンと同じくコインで。',
          '- 見た目だけ：顔でクマムシの大きさや強さが変わることはありません。',
        ],
      },
    },
  },
  {
    id: '2026-12-08-email-confirm-app',
    date: '2026-12-08',
    kind: 'update',
    text: {
      en: {
        title: 'Fixed: confirming your email from the app',
        body: [
          'Tapping the confirm link in our email now confirms your email and signs you in, wherever it opens. If it opened in your browser, the app kept asking you to confirm: now it checks again as soon as you come back to it.',
          '- There is also an “I’ve confirmed it” button on the Account page.',
        ],
      },
      es: {
        title: 'Corregido: confirmar tu correo desde la app',
        body: [
          'Al tocar el enlace de confirmación de nuestro correo, ahora se confirma tu correo y se inicia tu sesión, se abra donde se abra. Si se abría en el navegador, la app seguía pidiéndote que confirmaras: ahora lo vuelve a comprobar en cuanto regresas a ella.',
          '- También hay un botón «Ya lo confirmé» en la página Cuenta.',
        ],
      },
      'pt-BR': {
        title: 'Corrigido: confirmar seu e-mail pelo app',
        body: [
          'Tocar no link de confirmação do nosso e-mail agora confirma seu e-mail e entra na sua conta, onde quer que ele abra. Se ele abria no navegador, o app continuava pedindo a confirmação: agora ele verifica de novo assim que você volta para ele.',
          '- Também há um botão “Já confirmei” na página Conta.',
        ],
      },
      de: {
        title: 'Behoben: E-Mail-Bestätigung in der App',
        body: [
          'Ein Tipp auf den Bestätigungslink in unserer E-Mail bestätigt jetzt deine E-Mail und meldet dich an, egal wo er sich öffnet. Öffnete er sich im Browser, bat dich die App weiter um Bestätigung: Jetzt prüft sie es erneut, sobald du zu ihr zurückkehrst.',
          '- Auf der Konto-Seite gibt es außerdem den Knopf „Ich habe bestätigt“.',
        ],
      },
      fr: {
        title: 'Corrigé : confirmer ton e-mail depuis l’appli',
        body: [
          'Toucher le lien de confirmation de notre e-mail confirme maintenant ton e-mail et te connecte, où qu’il s’ouvre. S’il s’ouvrait dans le navigateur, l’appli continuait à te demander de confirmer : maintenant, elle vérifie à nouveau dès que tu y reviens.',
          '- Il y a aussi un bouton « C’est confirmé » sur la page Compte.',
        ],
      },
      ja: {
        title: '修正：アプリでのメール確認',
        body: [
          'メールの確認リンクをタップすると、開いた場所でメールが確認され、そのままログインできるようになりました。ブラウザで開いた場合にアプリが確認を求め続けていた問題も、アプリに戻った時点でもう一度確認するよう修正しました。',
          '- アカウントページに「確認しました」ボタンも追加しました。',
        ],
      },
    },
  },
  {
    id: '2026-12-07-today-card',
    date: '2026-12-07',
    kind: 'update',
    ships: '2026-12-06-daily-goals',
    text: {
      en: {
        title: 'Today: daily goals and Moss stamps',
        body: [
          'A small Today card now sits in the lobby: three easy goals a day, the same for everyone.',
          '- Finish a goal, get 20 Slime. Signed in, unfinished goals stay open for a while (up to three from earlier days).',
          '- Finish a match on a day to collect a Moss stamp. Every 7th stamp pays 150 Slime. Stamps never reset.',
          '- Goals and stamps pay Slime only, never coins, and are never for sale. Sign in to keep them; without an account they just count on this device.',
        ],
      },
      es: {
        title: 'Hoy: metas diarias y sellos de Musgo',
        body: [
          'Ahora hay una pequeña tarjeta Hoy en el salón: tres metas fáciles al día, iguales para todos.',
          '- Cumple una meta y gana 20 de Baba. Con sesión iniciada, las metas sin cumplir siguen abiertas un tiempo (hasta tres de días anteriores).',
          '- Termina una partida en un día para conseguir un sello de Musgo. Cada 7.º sello da 150 de Baba. Los sellos nunca se reinician.',
          '- Las metas y los sellos dan solo Baba, nunca monedas, y no se venden. Inicia sesión para conservarlos; sin cuenta solo cuentan en este dispositivo.',
        ],
      },
      'pt-BR': {
        title: 'Hoje: metas diárias e selos de Musgo',
        body: [
          'Agora há um pequeno cartão Hoje no lobby: três metas fáceis por dia, iguais para todos.',
          '- Cumpra uma meta e ganhe 20 de Gosma. Com a conta conectada, as metas não cumpridas ficam abertas por um tempo (até três de dias anteriores).',
          '- Termine uma partida em um dia para ganhar um selo de Musgo. Todo 7º selo dá 150 de Gosma. Os selos nunca são zerados.',
          '- Metas e selos dão só Gosma, nunca moedas, e não são vendidos. Entre na conta para guardá-los; sem conta, só contam neste dispositivo.',
        ],
      },
      de: {
        title: 'Heute: Tagesziele und Moosstempel',
        body: [
          'In der Lobby gibt es jetzt eine kleine Heute-Karte: drei leichte Ziele pro Tag, für alle gleich.',
          '- Erfülle ein Ziel und bekomme 20 Schleim. Angemeldet bleiben unerfüllte Ziele eine Weile offen (bis zu drei von früheren Tagen).',
          '- Beende an einem Tag ein Match, um einen Moosstempel zu sammeln. Jeder 7. Stempel gibt 150 Schleim. Stempel werden nie zurückgesetzt.',
          '- Ziele und Stempel geben nur Schleim, nie Münzen, und sind nicht käuflich. Melde dich an, um sie zu behalten; ohne Konto zählen sie nur auf diesem Gerät.',
        ],
      },
      fr: {
        title: 'Aujourd’hui : objectifs du jour et tampons de mousse',
        body: [
          'Une petite carte Aujourd’hui apparaît dans le salon : trois objectifs faciles par jour, les mêmes pour tous.',
          '- Atteins un objectif, gagne 20 de Slime. Si tu es connecté, les objectifs non atteints restent ouverts un moment (jusqu’à trois des jours précédents).',
          '- Termine une partie un jour donné pour gagner un tampon de mousse. Chaque 7e tampon rapporte 150 de Slime. Les tampons ne sont jamais remis à zéro.',
          '- Objectifs et tampons ne donnent que de la Slime, jamais de pièces, et ne sont jamais en vente. Connecte-toi pour les garder ; sans compte, ils ne comptent que sur cet appareil.',
        ],
      },
      ja: {
        title: '今日：デイリー目標とコケのスタンプ',
        body: [
          'ロビーに小さな「今日」カードが登場。1日3つの簡単な目標で、全員同じ内容です。',
          '- 目標を達成するとスライム20。ログイン中は、未達成の目標がしばらく残ります（前の日の分は3つまで）。',
          '- その日に試合を1回終えるとコケのスタンプが1つ。7個目ごとにスライム150。スタンプはリセットされません。',
          '- 目標とスタンプで手に入るのはスライムだけで、コインは出ず、販売もしません。ログインすると記録が残り、未ログインではこの端末だけで数えます。',
        ],
      },
    },
  },
  {
    id: '2026-12-07-drag-and-fire',
    date: '2026-12-07',
    kind: 'update',
    text: {
      en: {
        title: 'Drag to aim and throw, and trails that match the game',
        body: [
          '- New choice: Aim and fire. Drag out from your tardigrade, how far sets the power, and let go to throw. Let go close to your tardigrade to cancel.',
          '- Dragging now works with your aim look: the finger marker, line and colours match your crosshair.',
          '- Shot trails are now chunky dabs in your team colour, drawn like the rest of the game.',
          '- Pick Off, Aim or Aim and fire in Settings, under Game controls, or with the ? button in a match.',
        ],
      },
      es: {
        title: 'Arrastra para apuntar y lanzar, y estelas a juego con el juego',
        body: [
          '- Nueva opción: Apuntar y disparar. Arrastra desde tu tardígrado, la distancia fija la potencia, y suelta para lanzar. Suelta cerca de tu tardígrado para cancelar.',
          '- Arrastrar ahora usa tu estilo de mira: el marcador del dedo, la línea y los colores coinciden con tu mira.',
          '- Las estelas ahora son manchas gruesas del color de tu equipo, dibujadas como el resto del juego.',
          '- Elige Desactivado, Apuntar o Apuntar y disparar en Ajustes, en Controles del juego, o con el botón ? en una partida.',
        ],
      },
      'pt-BR': {
        title: 'Arraste para mirar e lançar, e rastros com o visual do jogo',
        body: [
          '- Nova opção: Mirar e atirar. Arraste a partir do seu tardígrado, a distância define a força, e solte para lançar. Solte perto do seu tardígrado para cancelar.',
          '- Arrastar agora usa o seu estilo de mira: o marcador do dedo, a linha e as cores combinam com a sua mira.',
          '- Os rastros agora são manchinhas grossas na cor do seu time, desenhadas como o resto do jogo.',
          '- Escolha Desligado, Mirar ou Mirar e atirar em Configurações, em Controles do jogo, ou no botão ? durante a partida.',
        ],
      },
      de: {
        title: 'Ziehen zum Zielen und Werfen, und Spuren im Stil des Spiels',
        body: [
          '- Neue Wahl: Zielen und feuern. Zieh von deinem Bärtierchen weg, die Länge bestimmt die Kraft, und lass zum Werfen los. Nah am Bärtierchen loslassen bricht ab.',
          '- Das Ziehen nutzt jetzt deinen Ziel-Look: Fingermarkierung, Linie und Farben passen zu deinem Fadenkreuz.',
          '- Flugspuren sind jetzt dicke Tupfer in deiner Teamfarbe, gezeichnet wie der Rest des Spiels.',
          '- Wähle Aus, Zielen oder Zielen und feuern in den Einstellungen unter Spielsteuerung oder mit der ?-Taste im Spiel.',
        ],
      },
      fr: {
        title: 'Glisse pour viser et lancer, et des traînées dans le style du jeu',
        body: [
          '- Nouveau choix : Viser et tirer. Glisse en t’éloignant de ton tardigrade, la distance règle la puissance, et relâche pour lancer. Relâche près de ton tardigrade pour annuler.',
          '- Le glissement reprend ton style de visée : le repère du doigt, la ligne et les couleurs vont avec ton viseur.',
          '- Les traînées sont maintenant des taches bien rondes à la couleur de ton équipe, dessinées comme le reste du jeu.',
          '- Choisis Désactivé, Viser ou Viser et tirer dans les Réglages, sous Commandes de jeu, ou avec le bouton ? en match.',
        ],
      },
      ja: {
        title: 'ドラッグで狙って投げる、ゲームらしい軌跡',
        body: [
          '- 新しい選択肢「狙って撃つ」。クマムシから外へドラッグし、長さがパワーになり、離すと投げます。クマムシの近くで離すとキャンセルです。',
          '- ドラッグが照準の見た目に合うようになりました。指のマーク、線、色が照準と同じです。',
          '- 軌跡はチームの色の太いしずくになり、ほかの絵と同じタッチで描かれます。',
          '- 設定の「ゲーム操作」か、試合中の？ボタンで、オフ・狙う・狙って撃つを選べます。',
        ],
      },
    },
  },
  {
    id: '2026-12-07-older-phones',
    date: '2026-12-07',
    kind: 'update',
    text: {
      en: {
        title: 'Fix for older phones',
        body: [
          '- Matches against the computer, lessons and challenges could fail on some older iPhones and Android phones. They now work.',
          '- If a match still misbehaves on your phone, tell us in the Roadmap ideas box.',
        ],
      },
      es: {
        title: 'Arreglo para móviles antiguos',
        body: [
          '- Las partidas contra el ordenador, las lecciones y los desafíos podían fallar en algunos iPhone y móviles Android antiguos. Ya funcionan.',
          '- Si una partida sigue fallando en tu móvil, cuéntanoslo en el buzón de ideas de la Hoja de ruta.',
        ],
      },
      'pt-BR': {
        title: 'Correção para celulares antigos',
        body: [
          '- Partidas contra o computador, lições e desafios podiam falhar em alguns iPhones e celulares Android mais antigos. Agora funcionam.',
          '- Se uma partida ainda der problema no seu celular, conte para nós na caixa de ideias do Roteiro.',
        ],
      },
      de: {
        title: 'Korrektur für ältere Handys',
        body: [
          '- Spiele gegen den Computer, Lektionen und Herausforderungen konnten auf manchen älteren iPhones und Android-Handys scheitern. Jetzt funktionieren sie.',
          '- Wenn ein Spiel auf deinem Handy trotzdem Probleme macht, sag es uns im Ideenkasten der Roadmap.',
        ],
      },
      fr: {
        title: 'Correctif pour les anciens téléphones',
        body: [
          '- Les parties contre l’ordinateur, les leçons et les défis pouvaient échouer sur certains anciens iPhone et téléphones Android. Ils fonctionnent maintenant.',
          '- Si une partie pose encore problème sur ton téléphone, dis-le-nous dans la boîte à idées de la Feuille de route.',
        ],
      },
      ja: {
        title: '古いスマホの不具合を修正',
        body: [
          '- 一部の古いiPhoneやAndroidで、コンピューター戦・レッスン・チャレンジが動かないことがありました。直りました。',
          '- まだ不具合がある場合は、ロードマップのアイデア箱で教えてください。',
        ],
      },
    },
  },
  {
    id: '2026-12-07-player-levels-update',
    date: '2026-12-07',
    kind: 'update',
    ships: '2026-12-06-player-levels',
    text: {
      en: {
        title: 'Player levels',
        body: [
          'Play, level up. Your level shows on your Stats page and by your name in online lobbies.',
          '- XP for finishing matches, winning, popping tardigrades and your daily challenge.',
          '- Every level pays Slime, and levels 10, 20, 30, 40 and 50 pay free coins too (with a confirmed email).',
          '- Levels never go down, never run out and never unlock anything you can’t earn another way. Matches you have already played count.',
        ],
      },
      es: {
        title: 'Niveles de jugador',
        body: [
          'Juega y sube de nivel. Tu nivel aparece en tu página de Estadísticas y junto a tu nombre en los salones en línea.',
          '- XP por terminar partidas, ganar, reventar tardígrados y el desafío diario.',
          '- Cada nivel da Baba, y los niveles 10, 20, 30, 40 y 50 también dan monedas gratis (con el correo confirmado).',
          '- Los niveles nunca bajan, nunca caducan y nunca desbloquean nada que no puedas conseguir de otra forma. Cuentan las partidas que ya jugaste.',
        ],
      },
      'pt-BR': {
        title: 'Níveis de jogador',
        body: [
          'Jogue e suba de nível. Seu nível aparece na página de Estatísticas e ao lado do seu nome nos lobbies online.',
          '- XP por terminar partidas, vencer, estourar tardígrados e o desafio diário.',
          '- Cada nível dá Gosma, e os níveis 10, 20, 30, 40 e 50 também dão moedas grátis (com o e-mail confirmado).',
          '- Os níveis nunca diminuem, nunca expiram e nunca liberam nada que você não possa ganhar de outro jeito. As partidas que você já jogou contam.',
        ],
      },
      de: {
        title: 'Spielerlevel',
        body: [
          'Spielen und aufsteigen. Dein Level steht auf deiner Statistikseite und neben deinem Namen in Online-Lobbys.',
          '- XP fürs Beenden von Matches, Siege, geplatzte Tardigraden und die tägliche Challenge.',
          '- Jedes Level gibt Schleim, und die Level 10, 20, 30, 40 und 50 geben zusätzlich Gratis-Münzen (mit bestätigter E-Mail).',
          '- Level sinken nie, laufen nie ab und schalten nichts frei, was du nicht auch anders verdienen kannst. Bereits gespielte Matches zählen.',
        ],
      },
      fr: {
        title: 'Niveaux de joueur',
        body: [
          'Joue, monte de niveau. Ton niveau s’affiche sur ta page Statistiques et près de ton nom dans les salons en ligne.',
          '- De l’XP pour finir des parties, gagner, éclater des tardigrades et le défi du jour.',
          '- Chaque niveau donne de la Slime, et les niveaux 10, 20, 30, 40 et 50 donnent aussi des pièces gratuites (avec un e-mail confirmé).',
          '- Les niveaux ne baissent jamais, n’expirent jamais et ne débloquent rien qu’on ne puisse gagner autrement. Les parties déjà jouées comptent.',
        ],
      },
      ja: {
        title: 'プレイヤーレベル',
        body: [
          '遊んでレベルアップ。レベルは統計ページとオンラインロビーの名前の横に表示されます。',
          '- 試合の完走、勝利、クマムシ撃破、デイリーチャレンジでXPが貯まります。',
          '- レベルごとにスライムがもらえ、レベル10・20・30・40・50では無料コインも（メール確認済みの場合）。',
          '- レベルは下がらず、期限もなく、ほかの方法で手に入らないものを解放することもありません。これまでに遊んだ試合も反映されます。',
        ],
      },
    },
  },
  {
    id: '2026-12-06-medals-rematch-update',
    date: '2026-12-06',
    kind: 'update',
    ships: '2026-12-06-medals-rematches',
    text: {
      en: {
        title: 'Medals, rematches and best of three',
        body: [
          '- Medals for great (and terrible) shots: Long shot, Double pop, Big hit, Into the drink and Own goal.',
          '- Rematch with the same teams and rules, or press Best of 3: first to two wins takes the series.',
          '- Online, the host can start a rematch straight from the results.',
          '- Share your daily challenge result without giving the map away.',
        ],
      },
      es: {
        title: 'Medallas, revanchas y al mejor de tres',
        body: [
          '- Medallas para los grandes disparos (y los desastrosos): Tiro lejano, Doble estallido, Golpetazo, Al agua y Gol en propia.',
          '- Revancha con los mismos equipos y reglas, o pulsa Al mejor de 3: gana la serie quien llegue a dos victorias.',
          '- En línea, el anfitrión puede empezar la revancha desde los resultados.',
          '- Comparte tu resultado del reto diario sin desvelar el mapa.',
        ],
      },
      'pt-BR': {
        title: 'Medalhas, revanches e melhor de três',
        body: [
          '- Medalhas para tiros incríveis (e terríveis): Tiro de longe, Estouro duplo, Pancada, Direto pra água e Gol contra.',
          '- Revanche com os mesmos times e regras, ou toque em Melhor de 3: quem fizer duas vitórias leva a série.',
          '- Online, o anfitrião pode começar a revanche direto dos resultados.',
          '- Compartilhe o resultado do desafio diário sem entregar o mapa.',
        ],
      },
      de: {
        title: 'Medaillen, Revanchen und Best of 3',
        body: [
          '- Medaillen für großartige (und furchtbare) Schüsse: Weitschuss, Doppelplatzer, Volltreffer, Ab ins Wasser und Eigentor.',
          '- Revanche mit denselben Teams und Regeln, oder tippe auf Best of 3: Wer zuerst zweimal gewinnt, holt die Serie.',
          '- Online kann der Host die Revanche direkt aus den Ergebnissen starten.',
          '- Teile dein Ergebnis der täglichen Herausforderung, ohne die Karte zu verraten.',
        ],
      },
      fr: {
        title: 'Médailles, revanches et au meilleur des trois',
        body: [
          '- Des médailles pour les tirs géniaux (et les ratés) : Tir lointain, Doublé, Gros coup, À la flotte et But contre son camp.',
          '- Revanche avec les mêmes équipes et règles, ou choisis Au meilleur des 3 : le premier à deux victoires remporte la série.',
          '- En ligne, l’hôte peut lancer la revanche depuis les résultats.',
          '- Partage ton résultat du défi quotidien sans dévoiler la carte.',
        ],
      },
      ja: {
        title: 'メダル、再戦、3本勝負',
        body: [
          '- すごい一発（とひどい一発）にメダル：ロングショット、ダブルポップ、大ダメージ、ドボン、オウンゴール。',
          '- 同じチームとルールで再戦。「3本勝負」を押せば、先に2勝したチームがシリーズを制します。',
          '- オンラインでは、ホストが結果画面からすぐに再戦を始められます。',
          '- マップを明かさずにデイリーチャレンジの結果をシェアできます。',
        ],
      },
    },
  },
  {
    id: '2026-12-06-clearer-styles',
    date: '2026-12-06',
    kind: 'update',
    text: {
      en: {
        title: 'Game styles you can see, and clearer rules',
        body: [
          '- Match setup now shows each game style as a picture card.',
          '- Customise is grouped into Teams, Rules, Weapons and hazards, and Map, shows what you changed, and has a Reset.',
          '- The Guide has Ways to play, with a Try it button for every style.',
          '- A ? by your weapon opens the firing controls in a match.',
          '- After a match the lobby may show a Did you know? tip. Switch them off in Settings → Accessibility.',
        ],
      },
      es: {
        title: 'Estilos de juego a la vista y reglas más claras',
        body: [
          '- Configurar partida muestra cada estilo de juego como una tarjeta con imagen.',
          '- Personalizar se agrupa en Equipos, Reglas, Armas y peligros y Mapa, muestra lo que cambiaste y tiene un botón para restablecer.',
          '- La Guía incluye Formas de jugar, con un botón Probar para cada estilo.',
          '- Un ? junto a tu arma abre los controles de disparo en la partida.',
          '- Después de una partida, el vestíbulo puede mostrar un «¿Sabías que…?». Puedes desactivarlos en Ajustes → Accesibilidad.',
        ],
      },
      'pt-BR': {
        title: 'Estilos de jogo à vista e regras mais claras',
        body: [
          '- Configurar partida agora mostra cada estilo de jogo como um cartão com figura.',
          '- Personalizar é dividido em Times, Regras, Armas e perigos e Mapa, mostra o que você mudou e tem um botão de redefinir.',
          '- O Guia ganhou Jeitos de jogar, com um botão Experimentar em cada estilo.',
          '- Um ? ao lado da arma abre os controles de tiro na partida.',
          '- Depois de uma partida, o saguão pode mostrar um “Você sabia?”. Desligue em Configurações → Acessibilidade.',
        ],
      },
      de: {
        title: 'Spielstile zum Ansehen und klarere Regeln',
        body: [
          '- Das Spiel-Setup zeigt jeden Spielstil als Bildkarte.',
          '- „Anpassen“ ist in Teams, Regeln, Waffen und Gefahren sowie Karte gegliedert, zeigt deine Änderungen und hat ein Zurücksetzen.',
          '- Die Anleitung hat „Spielweisen“, mit einem Ausprobieren-Knopf für jeden Stil.',
          '- Ein ? neben deiner Waffe öffnet im Spiel die Feuersteuerung.',
          '- Nach einem Spiel zeigt die Lobby vielleicht ein „Wusstest du schon?“. Abschalten unter Einstellungen → Barrierefreiheit.',
        ],
      },
      fr: {
        title: 'Des styles de jeu visibles et des règles plus claires',
        body: [
          '- Les réglages de la partie montrent chaque style de jeu sous forme de carte illustrée.',
          '- Personnaliser est rangé en Équipes, Règles, Armes et dangers et Carte, indique ce que tu as modifié et permet de réinitialiser.',
          '- Le Guide propose Façons de jouer, avec un bouton Essayer pour chaque style.',
          '- Un ? près de ton arme ouvre les commandes de tir pendant la partie.',
          '- Après une partie, le salon peut afficher un « Le savais-tu ? ». Désactive-les dans Réglages → Accessibilité.',
        ],
      },
      ja: {
        title: 'ゲームスタイルが見やすく、ルールもわかりやすく',
        body: [
          '- 試合設定で、ゲームスタイルを絵のカードで選べるようになりました。',
          '- カスタマイズは「チーム」「ルール」「武器と障害物」「マップ」に分かれ、変更点の表示とリセットもできます。',
          '- ガイドに「遊び方いろいろ」を追加。どのスタイルも「試す」ボタンで遊べます。',
          '- 試合中は武器の横の「?」で発射の操作を切り替えられます。',
          '- 試合のあと、ロビーに「知ってた？」のヒントが出ることがあります。設定 → アクセシビリティでオフにできます。',
        ],
      },
    },
  },
  {
    id: '2026-12-06-tardi-school-lessons',
    date: '2026-12-06',
    kind: 'update',
    text: {
      en: {
        title: 'Tardi School',
        body: [
          'The tutorial is now Tardi School, with a bigger first lesson and three short ones.',
          '- First lesson: blow a dummy into the sea, lob a grenade over a wall, two quick shotgun pops and a Raindrop Strike finale.',
          '- New lessons: wind and the Homing Spore, Algae Cluster and fuses, and the Fire Punch.',
          '- Open them any time; a new one is also pointed out each new day you play, and waits for you.',
        ],
      },
      es: {
        title: 'Escuela Tardi',
        body: [
          'El tutorial es ahora la Escuela Tardi, con una primera lección más espectacular y tres cortas.',
          '- Primera lección: manda un muñeco al mar, lanza una granada por encima de un muro, dos escopetazos rápidos y un final con la Lluvia de gotas.',
          '- Lecciones nuevas: el viento y la Espora Teledirigida, el Racimo de algas y las mechas, y el Puñetazo de Fuego.',
          '- Ábrelas cuando quieras; además, cada nuevo día que juegues se te señala una, y te espera.',
        ],
      },
      'pt-BR': {
        title: 'Escola Tardi',
        body: [
          'O tutorial agora é a Escola Tardi, com uma primeira lição maior e três curtas.',
          '- Primeira lição: jogue um boneco no mar, lance uma granada por cima de um muro, dois tiros rápidos de espingarda e um final com a chuva de gotas.',
          '- Lições novas: o vento e o Esporo Teleguiado, o cacho de algas e os pavios, e o Soco de Fogo.',
          '- Abra quando quiser; e a cada novo dia de jogo uma é indicada, e fica esperando você.',
        ],
      },
      de: {
        title: 'Tardi-Schule',
        body: [
          'Das Tutorial ist jetzt die Tardi-Schule, mit einer größeren ersten Lektion und drei kurzen.',
          '- Erste Lektion: eine Puppe ins Meer pusten, eine Granate über eine Mauer werfen, zwei schnelle Schrotschüsse und ein Regentropfen-Finale.',
          '- Neue Lektionen: Wind und Zielsuch-Spore, Algen-Streubombe und Zünder, und die Feuerfaust.',
          '- Öffne sie jederzeit; an jedem neuen Spieltag wird dir außerdem eine gezeigt, und sie wartet auf dich.',
        ],
      },
      fr: {
        title: 'L’école des tardis',
        body: [
          'Le tutoriel devient l’école des tardis, avec une première leçon plus spectaculaire et trois courtes.',
          '- Première leçon : envoie un mannequin à la mer, lance une grenade par-dessus un mur, deux tirs de fusil rapides et un bouquet final sous les gouttes.',
          '- Nouvelles leçons : le vent et la spore à tête chercheuse, la grappe d’algues et les mèches, et le poing de feu.',
          '- Ouvre-les quand tu veux ; à chaque nouveau jour de jeu, une leçon t’est aussi signalée, et elle t’attend.',
        ],
      },
      ja: {
        title: 'クマムシ学校',
        body: [
          'チュートリアルが「クマムシ学校」になりました。見せ場の増えた最初のレッスンと、短いレッスンが3つあります。',
          '- 最初のレッスン：的を海へ吹き飛ばし、壁越しに手榴弾を投げ、ショットガンで2体を撃ち、雨粒の一斉攻撃で締めくくります。',
          '- 新レッスン：風と追尾胞子、藻のクラスターと信管、ファイアパンチ。',
          '- いつでも受けられます。さらに、遊ぶ日が新しくなるたびに1つをお知らせし、受けるまで待っています。',
        ],
      },
    },
  },
  {
    id: '2026-12-06-touch-aiming',
    date: '2026-12-06',
    kind: 'update',
    ships: '2026-12-06-see-your-shots',
    text: {
      en: {
        title: 'Easier aiming by touch',
        body: [
          '- On touch screens a ring shows where to drag from, and you can drag the crosshair too.',
          '- While you drag, the angle and your last power show above your finger.',
          '- A mark on the power bar shows where you let go last time.',
        ],
      },
      es: {
        title: 'Apuntar con el dedo, más fácil',
        body: [
          '- En pantallas táctiles, un anillo muestra desde dónde arrastrar, y también puedes arrastrar la mira.',
          '- Mientras arrastras, el ángulo y tu última potencia aparecen encima del dedo.',
          '- Una marca en la barra de potencia muestra dónde soltaste la última vez.',
        ],
      },
      'pt-BR': {
        title: 'Mirar com o toque, mais fácil',
        body: [
          '- Em telas de toque, um anel mostra de onde arrastar, e você também pode arrastar a mira.',
          '- Enquanto você arrasta, o ângulo e a sua última força aparecem acima do dedo.',
          '- Uma marca na barra de força mostra onde você soltou da última vez.',
        ],
      },
      de: {
        title: 'Leichteres Zielen per Touch',
        body: [
          '- Auf Touchscreens zeigt ein Ring, von wo du ziehen kannst, und auch das Fadenkreuz lässt sich ziehen.',
          '- Beim Ziehen stehen Winkel und letzte Kraft über deinem Finger.',
          '- Eine Markierung am Kraftbalken zeigt, wo du zuletzt losgelassen hast.',
        ],
      },
      fr: {
        title: 'Une visée tactile plus facile',
        body: [
          '- Sur écran tactile, un anneau montre d’où glisser, et tu peux aussi faire glisser le réticule.',
          '- Pendant que tu glisses, l’angle et ta dernière puissance s’affichent au-dessus du doigt.',
          '- Un repère sur la barre de puissance montre où tu as lâché la dernière fois.',
        ],
      },
      ja: {
        title: 'タッチで狙いやすく',
        body: [
          '- タッチ画面では、ドラッグを始める場所をリングで表示。照準もドラッグできます。',
          '- ドラッグ中は、角度と前回のパワーが指の上に表示されます。',
          '- パワーバーの印で、前回どこで指を離したかがわかります。',
        ],
      },
    },
  },
  {
    id: '2026-12-06-shot-trails',
    date: '2026-12-06',
    kind: 'update',
    text: {
      en: {
        title: 'Shot trails',
        body: [
          '- Every shot now leaves a trail, so you can see where it flew.',
          '- Your last shot stays faintly on your next turn, with a cross where it landed.',
          '- Choose All, Last shot or Off in Settings, under Accessibility.',
        ],
      },
      es: {
        title: 'Estelas de disparo',
        body: [
          '- Ahora cada disparo deja una estela para que veas por dónde voló.',
          '- Tu último disparo se queda tenue en tu siguiente turno, con una cruz donde cayó.',
          '- Elige Todo, Último disparo o No en Ajustes, en Accesibilidad.',
        ],
      },
      'pt-BR': {
        title: 'Rastros dos tiros',
        body: [
          '- Agora cada tiro deixa um rastro, para você ver por onde ele voou.',
          '- O seu último tiro fica fraquinho no seu próximo turno, com um X onde caiu.',
          '- Escolha Tudo, Último tiro ou Desligado em Configurações, em Acessibilidade.',
        ],
      },
      de: {
        title: 'Flugspuren',
        body: [
          '- Jeder Schuss hinterlässt jetzt eine Spur, damit du siehst, wo er entlanggeflogen ist.',
          '- Dein letzter Schuss bleibt im nächsten Zug schwach sichtbar, mit einem Kreuz am Einschlag.',
          '- Wähle Alle, Letzter Schuss oder Aus in den Einstellungen unter Barrierefreiheit.',
        ],
      },
      fr: {
        title: 'Traînées des tirs',
        body: [
          '- Chaque tir laisse maintenant une traînée, pour voir par où il est passé.',
          '- Ton dernier tir reste en filigrane à ton tour suivant, avec une croix au point de chute.',
          '- Choisis Tout, Dernier tir ou Non dans les Paramètres, sous Accessibilité.',
        ],
      },
      ja: {
        title: '弾道の軌跡',
        body: [
          '- すべての弾が軌跡を残すようになり、どこを飛んだかがわかります。',
          '- 次の自分のターンには前の一発がうっすら残り、着弾点に×印がつきます。',
          '- 設定のアクセシビリティで「すべて」「前の一発」「オフ」を選べます。',
        ],
      },
    },
  },
  {
    id: '2026-12-06-see-your-shots',
    date: '2027-02-01',
    kind: 'coming',
    stage: 'now',
    text: {
      en: {
        title: 'See your shots',
        body: [
          'Aiming should be easier to learn, especially on a phone.',
          '- Trails that show where your shot flew.',
          '- Your last shot stays on screen, so you can correct your aim.',
          '- Easier aiming by touch.',
        ],
      },
      es: {
        title: 'Ve tus disparos',
        body: [
          'Aprender a apuntar debería ser más fácil, sobre todo en el móvil.',
          '- Estelas que muestran por dónde voló tu disparo.',
          '- Tu último disparo se queda en pantalla para que corrijas la puntería.',
          '- Apuntar con el dedo, más fácil.',
        ],
      },
      'pt-BR': {
        title: 'Veja seus tiros',
        body: [
          'Aprender a mirar deveria ser mais fácil, principalmente no celular.',
          '- Rastros que mostram por onde o seu tiro voou.',
          '- O seu último tiro fica na tela, para você corrigir a mira.',
          '- Mirar com o toque, mais fácil.',
        ],
      },
      de: {
        title: 'Sieh deine Schüsse',
        body: [
          'Zielen soll leichter zu lernen sein, vor allem auf dem Handy.',
          '- Flugspuren zeigen, wo dein Schuss entlanggeflogen ist.',
          '- Dein letzter Schuss bleibt sichtbar, damit du nachzielen kannst.',
          '- Leichteres Zielen per Touch.',
        ],
      },
      fr: {
        title: 'Voir ses tirs',
        body: [
          'Apprendre à viser devrait être plus facile, surtout sur téléphone.',
          '- Des traînées qui montrent par où ton tir est passé.',
          '- Ton dernier tir reste à l’écran pour corriger ta visée.',
          '- Une visée tactile plus facile.',
        ],
      },
      ja: {
        title: '弾道が見える',
        body: [
          '特にスマホで、狙い方をもっと覚えやすくします。',
          '- 撃った弾がどこを飛んだかわかる軌跡。',
          '- 前の一発が画面に残るので、狙いを直せます。',
          '- タッチ操作で狙いやすく。',
        ],
      },
    },
  },
  {
    id: '2026-12-06-tardi-school',
    date: '2027-03-01',
    kind: 'coming',
    stage: 'now',
    text: {
      en: {
        title: 'Tardi School: more lessons',
        body: [
          'The new first lesson and three short ones are in. Still to come:',
          '- Short lessons for more of the weapons.',
        ],
      },
      es: {
        title: 'Escuela Tardi: más lecciones',
        body: [
          'Ya están la nueva primera lección y tres cortas. Falta:',
          '- Lecciones cortas para más armas.',
        ],
      },
      'pt-BR': {
        title: 'Escola Tardi: mais lições',
        body: [
          'A nova primeira lição e três curtas já chegaram. Ainda falta:',
          '- Lições curtas para mais armas.',
        ],
      },
      de: {
        title: 'Tardi-Schule: mehr Lektionen',
        body: [
          'Die neue erste Lektion und drei kurze sind da. Noch offen:',
          '- Kurze Lektionen für mehr Waffen.',
        ],
      },
      fr: {
        title: 'L’école des tardis : plus de leçons',
        body: [
          'La nouvelle première leçon et trois courtes sont là. À venir :',
          '- De courtes leçons pour plus d’armes.',
        ],
      },
      ja: {
        title: 'クマムシ学校：レッスン追加',
        body: [
          '新しい最初のレッスンと短いレッスン3つを追加しました。今後の予定：',
          '- ほかの武器の短いレッスン。',
        ],
      },
    },
  },
  {
    id: '2026-12-06-medals-rematches',
    date: '2027-04-01',
    kind: 'coming',
    stage: 'next',
    text: {
      en: {
        title: 'Medals and rematches',
        body: [
          'More to cheer about, and a quicker way into the next match.',
          '- Medals for great (and terrible) shots.',
          '- Quick rematches and best of three.',
          '- Share your daily challenge result without spoiling it.',
        ],
      },
      es: {
        title: 'Medallas y revanchas',
        body: [
          'Más cosas que celebrar y una forma más rápida de empezar otra partida.',
          '- Medallas para los grandes disparos (y los desastrosos).',
          '- Revanchas rápidas y al mejor de tres.',
          '- Comparte tu resultado del reto diario sin destripar nada.',
        ],
      },
      'pt-BR': {
        title: 'Medalhas e revanches',
        body: [
          'Mais motivos para comemorar e um jeito mais rápido de começar a próxima partida.',
          '- Medalhas para tiros incríveis (e terríveis).',
          '- Revanches rápidas e melhor de três.',
          '- Compartilhe o resultado do desafio diário sem dar spoiler.',
        ],
      },
      de: {
        title: 'Medaillen und Revanchen',
        body: [
          'Mehr zum Jubeln und schneller ins nächste Match.',
          '- Medaillen für großartige (und furchtbare) Schüsse.',
          '- Schnelle Revanchen und Best of Three.',
          '- Teile dein Ergebnis der täglichen Herausforderung, ohne zu spoilern.',
        ],
      },
      fr: {
        title: 'Médailles et revanches',
        body: [
          'Plus de raisons de fêter ça, et la partie suivante plus vite.',
          '- Des médailles pour les tirs géniaux (et les ratés).',
          '- Revanches rapides et au meilleur des trois.',
          '- Partage ton résultat du défi quotidien sans rien gâcher.',
        ],
      },
      ja: {
        title: 'メダルと再戦',
        body: [
          '盛り上がる場面を増やし、次の試合へすばやく。',
          '- すごい一発（とひどい一発）にメダル。',
          '- すぐに再戦、3本勝負も。',
          '- デイリーチャレンジの結果をネタバレなしでシェア。',
        ],
      },
    },
  },
  {
    id: '2026-12-06-player-levels',
    date: '2027-06-01',
    kind: 'coming',
    stage: 'later',
    text: {
      en: {
        title: 'Player levels',
        body: [
          'A level that grows as you play, with rewards along the way.',
          '- Earned only by playing. It never drops or runs out.',
          '- Levels never unlock weapons or give an edge.',
        ],
      },
      es: {
        title: 'Niveles de jugador',
        body: [
          'Un nivel que sube según juegas, con recompensas por el camino.',
          '- Solo se gana jugando. Nunca baja ni caduca.',
          '- Los niveles nunca desbloquean armas ni dan ventaja.',
        ],
      },
      'pt-BR': {
        title: 'Níveis de jogador',
        body: [
          'Um nível que sobe conforme você joga, com recompensas pelo caminho.',
          '- Só se ganha jogando. Nunca cai nem expira.',
          '- Os níveis nunca desbloqueiam armas nem dão vantagem.',
        ],
      },
      de: {
        title: 'Spielerlevel',
        body: [
          'Ein Level, das beim Spielen wächst, mit Belohnungen auf dem Weg.',
          '- Nur durch Spielen. Es sinkt nie und verfällt nie.',
          '- Level schalten nie Waffen frei und geben keinen Vorteil.',
        ],
      },
      fr: {
        title: 'Niveaux de joueur',
        body: [
          'Un niveau qui monte en jouant, avec des récompenses en chemin.',
          '- Il se gagne uniquement en jouant. Il ne baisse jamais et n’expire pas.',
          '- Les niveaux ne débloquent jamais d’armes et ne donnent aucun avantage.',
        ],
      },
      ja: {
        title: 'プレイヤーレベル',
        body: [
          '遊ぶほど上がるレベル。途中でごほうびも。',
          '- 遊んで上げるだけ。下がることも、期限もありません。',
          '- レベルで武器が増えたり、有利になったりすることはありません。',
        ],
      },
    },
  },
  {
    id: '2026-12-06-daily-goals',
    date: '2027-08-01',
    kind: 'coming',
    stage: 'later',
    text: {
      en: {
        title: 'Daily goals',
        body: [
          'A few small goals to play for, with no streaks to lose.',
          '- Rewards for playing, added for you.',
          '- Days off cost you nothing.',
        ],
      },
      es: {
        title: 'Objetivos diarios',
        body: [
          'Unos pocos objetivos pequeños, sin rachas que perder.',
          '- Recompensas por jugar, que se añaden solas.',
          '- Descansar unos días no te cuesta nada.',
        ],
      },
      'pt-BR': {
        title: 'Metas diárias',
        body: [
          'Algumas metas pequenas para jogar, sem sequências a perder.',
          '- Recompensas por jogar, adicionadas automaticamente.',
          '- Tirar uns dias de folga não custa nada.',
        ],
      },
      de: {
        title: 'Tagesziele',
        body: [
          'Ein paar kleine Ziele, ohne Serien, die reißen können.',
          '- Belohnungen fürs Spielen, automatisch gutgeschrieben.',
          '- Pausentage kosten dich nichts.',
        ],
      },
      fr: {
        title: 'Objectifs du jour',
        body: [
          'Quelques petits objectifs, sans série à perdre.',
          '- Des récompenses pour avoir joué, ajoutées automatiquement.',
          '- Faire une pause ne te coûte rien.',
        ],
      },
      ja: {
        title: 'デイリー目標',
        body: [
          '小さな目標がいくつか。途切れて困る連続記録はありません。',
          '- 遊んだごほうびは自動で追加。',
          '- 休んでも何も失いません。',
        ],
      },
    },
  },
  {
    id: '2026-12-06-solo-adventure',
    date: '2027-12-01',
    kind: 'coming',
    stage: 'later',
    text: {
      en: {
        title: 'Solo adventure',
        body: [
          'A single-player journey of battles against the computer.',
          '- Battles and bosses to work through.',
          '- Stars to earn on each one.',
        ],
      },
      es: {
        title: 'Aventura en solitario',
        body: [
          'Un viaje para un jugador con batallas contra la máquina.',
          '- Batallas y jefes que superar.',
          '- Estrellas que ganar en cada uno.',
        ],
      },
      'pt-BR': {
        title: 'Aventura solo',
        body: [
          'Uma jornada para um jogador, com batalhas contra o computador.',
          '- Batalhas e chefes para vencer.',
          '- Estrelas para ganhar em cada um.',
        ],
      },
      de: {
        title: 'Solo-Abenteuer',
        body: [
          'Eine Einzelspieler-Reise voller Kämpfe gegen den Computer.',
          '- Kämpfe und Bosse, die du meistern kannst.',
          '- Sterne, die du dir jeweils verdienen kannst.',
        ],
      },
      fr: {
        title: 'Aventure solo',
        body: [
          'Un parcours en solo, fait de batailles contre l’ordinateur.',
          '- Des batailles et des boss à enchaîner.',
          '- Des étoiles à gagner à chaque fois.',
        ],
      },
      ja: {
        title: 'ひとり旅アドベンチャー',
        body: [
          'コンピュータとのバトルを進む、ひとり用の冒険。',
          '- バトルとボスに挑戦。',
          '- それぞれで星を獲得。',
        ],
      },
    },
  },
  {
    id: '2026-12-07-share-shot',
    date: '2027-02-01',
    kind: 'coming',
    stage: 'next',
    text: {
      en: {
        title: 'Share your best shot',
        body: [
          'Watch the best shot of your match again, and save it as a short clip to show friends.',
          '- No names or personal details in the clip.',
          '- Nothing to sign up for.',
        ],
      },
      es: {
        title: 'Comparte tu mejor disparo',
        body: [
          'Vuelve a ver el mejor disparo de tu partida y guárdalo como un clip corto para enseñárselo a tus amigos.',
          '- Sin nombres ni datos personales en el clip.',
          '- Sin tener que registrarte.',
        ],
      },
      'pt-BR': {
        title: 'Compartilhe seu melhor tiro',
        body: [
          'Reveja o melhor tiro da sua partida e salve como um clipe curto para mostrar aos amigos.',
          '- Sem nomes nem dados pessoais no clipe.',
          '- Sem precisar se cadastrar.',
        ],
      },
      de: {
        title: 'Teile deinen besten Schuss',
        body: [
          'Sieh dir den besten Schuss deines Spiels noch einmal an und speichere ihn als kurzen Clip für deine Freunde.',
          '- Keine Namen oder persönlichen Angaben im Clip.',
          '- Keine Anmeldung nötig.',
        ],
      },
      fr: {
        title: 'Partage ton meilleur tir',
        body: [
          'Revois le meilleur tir de ta partie et enregistre-le en court clip pour le montrer à tes amis.',
          '- Aucun nom ni donnée personnelle dans le clip.',
          '- Pas besoin de créer un compte.',
        ],
      },
      ja: {
        title: 'ベストショットを共有',
        body: [
          '試合のベストショットをもう一度見て、短いクリップとして保存し、友だちに見せられます。',
          '- クリップに名前や個人情報は入りません。',
          '- 登録は不要です。',
        ],
      },
    },
  },
  {
    id: '2026-12-07-weekend-rule',
    date: '2027-03-15',
    kind: 'coming',
    stage: 'next',
    text: {
      en: {
        title: 'Weekend rule',
        body: [
          'A silly rule for quick play every weekend, like low gravity or all bats.',
          '- It comes back every week.',
          '- Normal matches stay exactly as they are.',
        ],
      },
      es: {
        title: 'Regla del fin de semana',
        body: [
          'Una regla absurda para partidas rápidas cada fin de semana, como poca gravedad o todo murciélagos.',
          '- Vuelve cada semana.',
          '- Las partidas normales siguen igual.',
        ],
      },
      'pt-BR': {
        title: 'Regra do fim de semana',
        body: [
          'Uma regra divertida para partidas rápidas todo fim de semana, como gravidade baixa ou só morcegos.',
          '- Ela volta toda semana.',
          '- As partidas normais continuam como são.',
        ],
      },
      de: {
        title: 'Wochenendregel',
        body: [
          'Jedes Wochenende eine alberne Regel für Schnellspiele, etwa wenig Schwerkraft oder nur Fledermäuse.',
          '- Sie kommt jede Woche wieder.',
          '- Normale Spiele bleiben wie sie sind.',
        ],
      },
      fr: {
        title: 'Règle du week-end',
        body: [
          'Chaque week-end, une règle folle pour les parties rapides, comme la faible gravité ou rien que des chauves-souris.',
          '- Elle revient chaque semaine.',
          '- Les parties normales ne changent pas.',
        ],
      },
      ja: {
        title: '週末ルール',
        body: [
          '毎週末、低重力やコウモリだけなど、おかしなルールのクイックプレイ。',
          '- 毎週くり返します。',
          '- ふだんの試合はそのままです。',
        ],
      },
    },
  },
  {
    id: '2026-12-07-try-on',
    date: '2027-04-01',
    kind: 'coming',
    stage: 'next',
    text: {
      en: {
        title: 'Try on and wish list',
        body: [
          'Try any look on your own tardigrade before you decide, and pin the one you want most.',
          '- No pop-ups, no pressure.',
          '- Your wish shows how close you are.',
        ],
      },
      es: {
        title: 'Pruébatelo y lista de deseos',
        body: [
          'Prueba cualquier look en tu tardígrado antes de decidir y fija el que más quieras.',
          '- Sin ventanas emergentes ni presión.',
          '- Tu deseo muestra cuánto te falta.',
        ],
      },
      'pt-BR': {
        title: 'Experimente e lista de desejos',
        body: [
          'Experimente qualquer visual no seu tardígrado antes de decidir e fixe o que você mais quer.',
          '- Sem pop-ups e sem pressão.',
          '- Seu desejo mostra quanto falta.',
        ],
      },
      de: {
        title: 'Anprobieren und Wunschliste',
        body: [
          'Probiere jedes Aussehen an deinem Bärtierchen aus, bevor du dich entscheidest, und merke dir deinen Favoriten.',
          '- Keine Pop-ups, kein Druck.',
          '- Dein Wunsch zeigt, wie nah du dran bist.',
        ],
      },
      fr: {
        title: 'Essayer et liste d’envies',
        body: [
          'Essaie n’importe quel look sur ton tardigrade avant de te décider, et épingle celui que tu veux le plus.',
          '- Pas de fenêtres, pas de pression.',
          '- Ton souhait montre où tu en es.',
        ],
      },
      ja: {
        title: '試着とほしいものリスト',
        body: [
          '決める前に、どんな見た目も自分のクマムシで試せます。いちばんほしいものを1つ固定できます。',
          '- ポップアップも、急かしもありません。',
          '- あとどれくらいかが見えます。',
        ],
      },
    },
  },
  {
    id: '2026-12-07-journal',
    date: '2027-06-01',
    kind: 'coming',
    stage: 'later',
    text: {
      en: {
        title: 'Tardi journal',
        body: [
          'A book of every weapon, medal, hat and map you have found, with blank pages for what is left.',
          '- Little hints for how to find each one.',
          '- Collect at your own pace.',
        ],
      },
      es: {
        title: 'Diario tardi',
        body: [
          'Un libro con cada arma, medalla, sombrero y mapa que has encontrado, con páginas en blanco para lo que falta.',
          '- Pequeñas pistas para encontrar cada uno.',
          '- Colecciona a tu ritmo.',
        ],
      },
      'pt-BR': {
        title: 'Diário tardi',
        body: [
          'Um livro com cada arma, medalha, chapéu e mapa que você encontrou, com páginas em branco para o que falta.',
          '- Dicas para achar cada um.',
          '- Colecione no seu ritmo.',
        ],
      },
      de: {
        title: 'Tardi-Tagebuch',
        body: [
          'Ein Buch mit jeder Waffe, Medaille, Mütze und Karte, die du gefunden hast, mit leeren Seiten für den Rest.',
          '- Kleine Hinweise, wie du jedes findest.',
          '- Sammle in deinem Tempo.',
        ],
      },
      fr: {
        title: 'Journal tardi',
        body: [
          'Un livre avec chaque arme, médaille, chapeau et carte que tu as trouvés, et des pages vides pour la suite.',
          '- De petits indices pour trouver chacun.',
          '- Collectionne à ton rythme.',
        ],
      },
      ja: {
        title: 'クマムシ日記',
        body: [
          '見つけた武器・メダル・帽子・マップを集めた本。まだのものは白紙のページです。',
          '- 見つけ方のヒントつき。',
          '- 自分のペースで集められます。',
        ],
      },
    },
  },
  {
    id: '2026-12-07-friends-board',
    date: '2027-09-01',
    kind: 'coming',
    stage: 'later',
    text: {
      en: {
        title: 'Friends board',
        body: [
          'See how your friends did in the daily challenges, and your record against each of them.',
          '- Only people you have added.',
          '- Friendly, never shaming.',
        ],
      },
      es: {
        title: 'Tablón de amigos',
        body: [
          'Mira cómo les fue a tus amigos en los desafíos diarios y tu récord contra cada uno.',
          '- Solo gente que has añadido.',
          '- Amistoso, sin humillar.',
        ],
      },
      'pt-BR': {
        title: 'Placar de amigos',
        body: [
          'Veja como seus amigos foram nos desafios diários e o seu histórico contra cada um.',
          '- Só quem você adicionou.',
          '- Amigável, sem constranger.',
        ],
      },
      de: {
        title: 'Freundestafel',
        body: [
          'Sieh, wie deine Freunde bei den Tagesaufgaben abgeschnitten haben, und deine Bilanz gegen jeden.',
          '- Nur Leute, die du hinzugefügt hast.',
          '- Freundlich, nie beschämend.',
        ],
      },
      fr: {
        title: 'Tableau des amis',
        body: [
          'Vois comment tes amis ont fait aux défis du jour, et ton bilan face à chacun.',
          '- Seulement les amis que tu as ajoutés.',
          '- Amical, jamais humiliant.',
        ],
      },
      ja: {
        title: 'フレンドボード',
        body: [
          'デイリーチャレンジの友だちの結果と、それぞれとの対戦成績が見られます。',
          '- 追加した人だけ。',
          '- なかよく、はじをかかせません。',
        ],
      },
    },
  },
  {
    id: '2026-12-07-trick-shots',
    date: '2027-10-01',
    kind: 'coming',
    stage: 'later',
    text: {
      en: {
        title: 'Trick shot ladder',
        body: [
          'Puzzles where one clever shot clears the board, getting trickier as you climb.',
          '- Short and quick to try again.',
          '- Checked the same way as the daily challenges.',
        ],
      },
      es: {
        title: 'Escalera de tiros magistrales',
        body: [
          'Puzles en los que un disparo ingenioso despeja el tablero, cada vez más difíciles.',
          '- Cortos y rápidos de repetir.',
          '- Se comprueban igual que los desafíos diarios.',
        ],
      },
      'pt-BR': {
        title: 'Escada de tiros especiais',
        body: [
          'Quebra-cabeças em que um tiro esperto limpa o cenário, cada vez mais difíceis.',
          '- Curtos e rápidos de repetir.',
          '- Conferidos como os desafios diários.',
        ],
      },
      de: {
        title: 'Trickschuss-Leiter',
        body: [
          'Rätsel, bei denen ein cleverer Schuss alles löst, immer kniffliger.',
          '- Kurz und schnell noch einmal versucht.',
          '- Geprüft wie die Tagesaufgaben.',
        ],
      },
      fr: {
        title: 'Échelle des tirs d’adresse',
        body: [
          'Des énigmes où un seul tir malin règle tout, de plus en plus difficiles.',
          '- Courtes et faciles à recommencer.',
          '- Vérifiées comme les défis du jour.',
        ],
      },
      ja: {
        title: 'トリックショット・ラダー',
        body: [
          'うまい一発で全部倒すパズル。上るほどむずかしくなります。',
          '- 短くて、すぐやり直せます。',
          '- デイリーチャレンジと同じ方法でチェックします。',
        ],
      },
    },
  },
  {
    id: '2026-12-07-couch-tournament',
    date: '2027-11-01',
    kind: 'coming',
    stage: 'later',
    text: {
      en: {
        title: 'Couch tournament',
        body: [
          'A bracket for friends passing one device around, with a winner at the end.',
          '- Two to eight players.',
          '- No accounts needed.',
        ],
      },
      es: {
        title: 'Torneo en el sofá',
        body: [
          'Un cuadro de torneo para amigos que se pasan un dispositivo, con un ganador al final.',
          '- De dos a ocho jugadores.',
          '- Sin cuentas.',
        ],
      },
      'pt-BR': {
        title: 'Torneio no sofá',
        body: [
          'Uma chave de torneio para amigos que passam um aparelho de mão em mão, com um vencedor no fim.',
          '- De dois a oito jogadores.',
          '- Sem contas.',
        ],
      },
      de: {
        title: 'Sofa-Turnier',
        body: [
          'Ein Turnierbaum für Freunde an einem Gerät, mit einem Sieger am Ende.',
          '- Zwei bis acht Spieler.',
          '- Keine Konten nötig.',
        ],
      },
      fr: {
        title: 'Tournoi sur le canapé',
        body: [
          'Un tableau de tournoi pour des amis qui se passent un appareil, avec un vainqueur à la fin.',
          '- De deux à huit joueurs.',
          '- Pas besoin de compte.',
        ],
      },
      ja: {
        title: 'ソファ・トーナメント',
        body: [
          '1台を回して遊ぶ友だち向けのトーナメント表。最後に優勝者が決まります。',
          '- 2〜8人。',
          '- アカウントは不要です。',
        ],
      },
    },
  },
  {
    id: '2026-12-07-boss-co-op',
    date: '2028-01-01',
    kind: 'coming',
    stage: 'later',
    text: {
      en: {
        title: 'Co-op boss',
        body: [
          'Team up with friends against one giant boss.',
          '- Win or lose together.',
          '- Needs its own design first.',
        ],
      },
      es: {
        title: 'Jefe cooperativo',
        body: [
          'Únete a tus amigos contra un jefe gigante.',
          '- Ganan o pierden juntos.',
          '- Primero necesita su propio diseño.',
        ],
      },
      'pt-BR': {
        title: 'Chefão cooperativo',
        body: [
          'Junte-se aos amigos contra um chefão gigante.',
          '- Vocês vencem ou perdem juntos.',
          '- Precisa primeiro de um design próprio.',
        ],
      },
      de: {
        title: 'Koop-Boss',
        body: [
          'Tu dich mit Freunden gegen einen riesigen Boss zusammen.',
          '- Ihr gewinnt oder verliert gemeinsam.',
          '- Braucht zuerst ein eigenes Design.',
        ],
      },
      fr: {
        title: 'Boss en coop',
        body: [
          'Allie-toi à tes amis contre un boss géant.',
          '- Vous gagnez ou perdez ensemble.',
          '- Demande d’abord sa propre conception.',
        ],
      },
      ja: {
        title: '協力ボス戦',
        body: [
          '友だちと力を合わせて、巨大ボスに挑みます。',
          '- 勝つのも負けるのもみんな一緒。',
          '- まず専用の設計が必要です。',
        ],
      },
    },
  },
  {
    id: '2026-12-03-rope-ghost-phone-portrait',
    date: '2026-12-03',
    kind: 'update',
    text: {
      en: {
        title: 'Race your own ghost, and the Android app stays sideways',
        body: [
          '- The daily Rope Race now has a ghost: on its go it swings the same line as your fastest try so far, so you race yourself.',
          '- Android: some phones let the game show upright in a squashed, zoomed-in layout. It now always asks you to turn the phone sideways.',
        ],
      },
      es: {
        title: 'Corre contra tu fantasma, y la app de Android se queda en horizontal',
        body: [
          '- La Carrera de Cuerda diaria ahora tiene un fantasma: en su turno repite el recorrido de tu intento más rápido hasta ahora, así que corres contra ti mismo.',
          '- Android: en algunos móviles el juego se veía en vertical, ampliado y deformado. Ahora siempre te pide que gires el móvil.',
        ],
      },
      'pt-BR': {
        title: 'Corra contra o seu fantasma, e o app Android fica na horizontal',
        body: [
          '- A Corrida de Corda diária agora tem um fantasma: na vez dele, ele repete o caminho da sua tentativa mais rápida até agora, então você corre contra si mesmo.',
          '- Android: em alguns celulares o jogo aparecia na vertical, ampliado e espremido. Agora ele sempre pede para virar o celular.',
        ],
      },
      de: {
        title: 'Renne gegen deinen eigenen Geist, und die Android-App bleibt quer',
        body: [
          '- Das tägliche Seilrennen hat jetzt einen Geist: In seinem Zug schwingt er dieselbe Linie wie dein bisher schnellster Versuch, du trittst also gegen dich selbst an.',
          '- Android: Auf manchen Handys erschien das Spiel hochkant, gezoomt und gequetscht. Jetzt bittet es immer darum, das Handy zu drehen.',
        ],
      },
      fr: {
        title: 'Courez contre votre fantôme, et l’appli Android reste en paysage',
        body: [
          '- La Course de Corde quotidienne a maintenant un fantôme : à son tour, il refait la trajectoire de votre essai le plus rapide jusqu’ici, vous courez donc contre vous-même.',
          '- Android : sur certains téléphones, le jeu s’affichait en portrait, zoomé et écrasé. Il demande désormais toujours de tourner le téléphone.',
        ],
      },
      ja: {
        title: '自分のゴーストとレース、Androidアプリは横向きのまま',
        body: [
          '- 毎日のロープレースにゴーストが登場。ゴーストの番では、これまでの最速の挑戦と同じ軌道でスイングするので、自分自身と競えます。',
          '- Android：一部のスマホで、ゲームが縦向きのまま拡大されて崩れて表示される問題を修正。常にスマホを横向きにするよう案内します。',
        ],
      },
    },
  },
  {
    id: '2026-12-02-creator-codes',
    date: '2026-12-02',
    kind: 'update',
    text: {
      en: {
        title: 'Make videos? Get a creator code',
        body: [
          'YouTubers, streamers and TikTokers can now apply for their own creator code at tardigeddon.com/creators.',
          '- Players who join with your code get 500 free coins and the Superfan pack.',
          '- You get 10% of what reaches us from their coin spending (after VAT and store fees) for 12 months, and a ⭐ creator badge.',
        ],
      },
      es: {
        title: '¿Haces vídeos? Pide un código de creador',
        body: [
          'Los youtubers, streamers y tiktokers ya pueden pedir su propio código de creador en tardigeddon.com/creators.',
          '- Los jugadores que se unen con tu código reciben 500 monedas gratis y el pack Superfán.',
          '- Tú recibes el 10 % de lo que nos llega de lo que gasten en monedas (después del IVA y las comisiones de la tienda) durante 12 meses, y una insignia ⭐ de creador.',
        ],
      },
      'pt-BR': {
        title: 'Faz vídeos? Peça um código de criador',
        body: [
          'YouTubers, streamers e tiktokers agora podem pedir seu próprio código de criador em tardigeddon.com/creators.',
          '- Quem entra com seu código ganha 500 moedas grátis e o pacote Superfã.',
          '- Você ganha 10% do que chega até nós do que eles gastarem em moedas (depois de impostos e taxas da loja) por 12 meses, e um selo ⭐ de criador.',
        ],
      },
      de: {
        title: 'Du machst Videos? Hol dir einen Creator-Code',
        body: [
          'YouTuber, Streamer und TikToker können jetzt auf tardigeddon.com/creators ihren eigenen Creator-Code beantragen.',
          '- Spieler, die mit deinem Code dazukommen, bekommen 500 Gratis-Münzen und das Superfan-Paket.',
          '- Du bekommst 12 Monate lang 10 % von dem, was von ihren Münzkäufen bei uns ankommt (nach Mehrwertsteuer und Store-Gebühren), und ein ⭐ Creator-Abzeichen.',
        ],
      },
      fr: {
        title: 'Tu fais des vidéos ? Demande un code créateur',
        body: [
          'Les youtubeurs, streamers et tiktokeurs peuvent maintenant demander leur propre code créateur sur tardigeddon.com/creators.',
          '- Les joueurs qui arrivent avec ton code reçoivent 500 pièces gratuites et le pack Superfan.',
          '- Tu reçois 10 % de ce qui nous revient de leurs achats de pièces (après TVA et frais de la boutique) pendant 12 mois, et un badge ⭐ de créateur.',
        ],
      },
      ja: {
        title: '動画を作っている方へ：クリエイターコード',
        body: [
          'YouTuber、配信者、TikTokerの方は、tardigeddon.com/creators から自分専用のクリエイターコードを申し込めるようになりました。',
          '- あなたのコードで参加したプレイヤーは、無料コイン500枚とスーパーファンパックがもらえます。',
          '- あなたには12か月間、その人たちのコイン購入から当社に入る額（税金とストア手数料を引いた後）の10%と、⭐クリエイターバッジが入ります。',
        ],
      },
    },
  },
  {
    id: '2026-12-01-news-signup-dismiss',
    date: '2026-12-01',
    kind: 'update',
    text: {
      en: {
        title: 'Hide the email sign-up',
        body: ['The “Keep up to date by email” card on the News page now has a “Not now” button, so you can hide it for good. It is still on your Account page if you change your mind.'],
      },
      es: {
        title: 'Oculta el aviso del correo',
        body: ['La tarjeta «Mantente al día por correo» de la página de Noticias ahora tiene un botón «Ahora no» para ocultarla para siempre. Sigue disponible en tu página de Cuenta por si cambias de idea.'],
      },
      'pt-BR': {
        title: 'Esconda o convite do e-mail',
        body: ['O cartão «Fique por dentro por e-mail» na página de Novidades agora tem um botão «Agora não» para escondê-lo de vez. Ele continua na página da sua Conta, se mudar de ideia.'],
      },
      de: {
        title: 'E-Mail-Anmeldung ausblenden',
        body: ['Die Karte „Per E-Mail auf dem Laufenden bleiben“ auf der Neuigkeiten-Seite hat jetzt einen Button „Nicht jetzt“, mit dem du sie dauerhaft ausblendest. Auf deiner Konto-Seite findest du sie weiterhin, falls du es dir anders überlegst.'],
      },
      fr: {
        title: 'Masquer l’inscription par e-mail',
        body: ['La carte « Reste informé par e-mail » de la page Actualités a maintenant un bouton « Pas maintenant » pour la masquer définitivement. Elle reste sur ta page Compte si tu changes d’avis.'],
      },
      ja: {
        title: 'メール登録の案内を非表示に',
        body: ['ニュースページの「メールで最新情報を受け取る」カードに「あとで」ボタンを追加しました。押すとずっと非表示になります。気が変わったら、アカウントページからいつでも登録できます。'],
      },
    },
  },
  {
    id: '2026-12-01-out-now',
    date: '2026-12-01',
    kind: 'update',
    ships: '2026-12-01-launch',
    text: {
      en: {
        title: 'TardiGeddon is out!',
        body: [
          'TardiGeddon is open to everyone: play in your browser, or get the app for iPhone and iPad on the App Store, or for Android on Google Play.',
          '- One account everywhere: your teams, Slime and looks follow you between the browser and the apps.',
          '- The first 1,000 players to make an account by 31 December get the Early bird pack.',
        ],
      },
      es: {
        title: '¡TardiGeddon ya está aquí!',
        body: [
          'TardiGeddon está abierto a todo el mundo: juega en tu navegador o descarga la app para iPhone y iPad en el App Store, o para Android en Google Play.',
          '- Una cuenta para todo: tus equipos, tu Baba y tus aspectos te siguen entre el navegador y las apps.',
          '- Los primeros 1000 jugadores que creen una cuenta antes del 31 de diciembre (incluido) reciben el Pack Madrugador.',
        ],
      },
      'pt-BR': {
        title: 'TardiGeddon chegou!',
        body: [
          'O TardiGeddon está aberto para todos: jogue no seu navegador ou baixe o app para iPhone e iPad na App Store, ou para Android no Google Play.',
          '- Uma conta para tudo: seus times, sua Gosma e seus visuais acompanham você entre o navegador e os apps.',
          '- Os primeiros 1.000 jogadores que criarem uma conta até 31 de dezembro ganham o Pacote Madrugador.',
        ],
      },
      de: {
        title: 'TardiGeddon ist da!',
        body: [
          'TardiGeddon ist für alle geöffnet: Spiel im Browser oder hol dir die App für iPhone und iPad im App Store oder für Android bei Google Play.',
          '- Ein Konto für alles: Deine Teams, dein Schleim und deine Looks begleiten dich zwischen Browser und Apps.',
          '- Die ersten 1.000 Spieler, die bis zum 31. Dezember ein Konto erstellen, bekommen das Frühaufsteher-Paket.',
        ],
      },
      fr: {
        title: 'TardiGeddon est sorti !',
        body: [
          'TardiGeddon est ouvert à tout le monde : joue dans ton navigateur, ou télécharge l’appli pour iPhone et iPad sur l’App Store, ou pour Android sur Google Play.',
          '- Un seul compte partout : tes équipes, ton Slime et tes looks te suivent entre le navigateur et les applis.',
          '- Les 1 000 premiers joueurs à créer un compte d’ici le 31 décembre reçoivent le Pack Lève-tôt.',
        ],
      },
      ja: {
        title: 'TardiGeddon、ついにリリース！',
        body: [
          'TardiGeddonが一般公開されました。ブラウザで遊ぶか、iPhone・iPad版はApp Store、Android版はGoogle Playからアプリをダウンロードできます。',
          '- アカウントはひとつでOK：チーム、スライム、見た目はブラウザとアプリの間で引き継がれます。',
          '- 12月31日までにアカウントを作った最初の1,000人には、アーリーバードパックをプレゼント。',
        ],
      },
    },
  },
  {
    id: '2026-11-27-site-menu-scroll',
    date: '2026-11-27',
    kind: 'update',
    text: {
      en: {
        title: 'Website menu scrolls again',
        body: ['- Fixed: on phones and short screens, the menu on tardigeddon.com would not scroll, so the links at the bottom were out of reach.'],
      },
      es: {
        title: 'El menú de la web vuelve a desplazarse',
        body: ['- Corregido: en móviles y pantallas bajas, el menú de tardigeddon.com no se desplazaba, así que no se llegaba a los enlaces de abajo.'],
      },
      'pt-BR': {
        title: 'O menu do site volta a rolar',
        body: ['- Corrigido: em celulares e telas baixas, o menu de tardigeddon.com não rolava, então não dava para chegar aos links de baixo.'],
      },
      de: {
        title: 'Das Website-Menü scrollt wieder',
        body: ['- Behoben: Auf Handys und niedrigen Bildschirmen ließ sich das Menü auf tardigeddon.com nicht scrollen, die unteren Links waren nicht erreichbar.'],
      },
      fr: {
        title: 'Le menu du site défile à nouveau',
        body: ['- Corrigé : sur téléphone et sur les écrans peu hauts, le menu de tardigeddon.com ne défilait pas, et les liens du bas étaient hors de portée.'],
      },
      ja: {
        title: 'サイトのメニューがスクロールできるように',
        body: ['- 修正：スマホや縦の短い画面で、tardigeddon.com のメニューがスクロールできず、下のリンクに届かない問題を直しました。'],
      },
    },
  },
  {
    id: '2026-11-20-lighter-rain',
    date: '2026-11-20',
    kind: 'update',
    text: {
      en: {
        title: 'Lighter rain, cooler phones',
        body: [
          '- Rain and storms are lighter and see-through, so they no longer hide the game. Lightning flashes are softer too.',
          '- Phones run cooler: the game draws fewer frames while nothing is moving, and full speed again as soon as you touch the screen.',
          '- Deleting an account that has a password now always asks for that password.',
          '- Fixed: the room code was hard to read in dark mode.',
        ],
      },
      es: {
        title: 'Lluvia más ligera, móviles más frescos',
        body: [
          '- La lluvia y las tormentas son más ligeras y transparentes, así que ya no tapan el juego. Los relámpagos también son más suaves.',
          '- Los móviles se calientan menos: el juego dibuja menos imágenes mientras nada se mueve, y vuelve a toda velocidad en cuanto tocas la pantalla.',
          '- Eliminar una cuenta que tiene contraseña ahora siempre pide esa contraseña.',
          '- Corregido: el código de sala se leía mal en modo oscuro.',
        ],
      },
      'pt-BR': {
        title: 'Chuva mais leve, celulares mais frios',
        body: [
          '- A chuva e as tempestades estão mais leves e transparentes, então não escondem mais o jogo. Os relâmpagos também estão mais suaves.',
          '- Os celulares esquentam menos: o jogo desenha menos quadros enquanto nada se mexe, e volta à velocidade total assim que você toca na tela.',
          '- Apagar uma conta que tem senha agora sempre pede essa senha.',
          '- Corrigido: o código da sala era difícil de ler no modo escuro.',
        ],
      },
      de: {
        title: 'Leichterer Regen, kühlere Handys',
        body: [
          '- Regen und Gewitter sind leichter und durchsichtig, sie verdecken das Spiel nicht mehr. Auch die Blitze sind sanfter.',
          '- Handys bleiben kühler: Solange sich nichts bewegt, zeichnet das Spiel weniger Bilder, und sobald du den Bildschirm berührst, wieder mit voller Geschwindigkeit.',
          '- Wer ein Konto mit Passwort löscht, wird jetzt immer nach diesem Passwort gefragt.',
          '- Behoben: Der Raumcode war im dunklen Modus schwer zu lesen.',
        ],
      },
      fr: {
        title: 'Pluie plus légère, téléphones plus frais',
        body: [
          '- La pluie et les orages sont plus légers et transparents : ils ne cachent plus le jeu. Les éclairs sont aussi plus doux.',
          '- Les téléphones chauffent moins : le jeu dessine moins d’images quand rien ne bouge, et repasse à pleine vitesse dès que tu touches l’écran.',
          '- Supprimer un compte qui a un mot de passe demande maintenant toujours ce mot de passe.',
          '- Corrigé : le code du salon était difficile à lire en mode sombre.',
        ],
      },
      ja: {
        title: '雨が軽く、スマホが熱くなりにくく',
        body: [
          '- 雨と嵐が軽く、透けて見えるようになり、ゲームが見えにくくなることはもうありません。稲妻の光もやわらかくなりました。',
          '- スマホが熱くなりにくくなりました：何も動いていない間は描くフレームを減らし、画面に触れるとすぐに元の速さに戻ります。',
          '- パスワードのあるアカウントを削除するときは、必ずそのパスワードを入力するようになりました。',
          '- 修正：ダークモードでルームコードが読みにくかった問題。',
        ],
      },
    },
  },
  {
    id: '2026-11-15-smooth-camera',
    date: '2026-11-15',
    kind: 'update',
    text: {
      en: {
        title: 'A smoother camera',
        body: [
          '- The camera now glides from one thing to the next (a shot, a blast, the next turn) instead of jumping there, so it’s easier to follow what’s happening.',
          '- Weapons that split into several bits: the camera follows the whole cluster, or one bit to the end, instead of hopping between them.',
        ],
      },
      es: {
        title: 'Una cámara más suave',
        body: [
          '- La cámara ahora se desliza de una cosa a la siguiente (un disparo, una explosión, el turno siguiente) en vez de saltar, así es más fácil seguir lo que pasa.',
          '- Armas que se dividen en varios trozos: la cámara sigue todo el grupo, o un trozo hasta el final, en vez de saltar de uno a otro.',
        ],
      },
      'pt-BR': {
        title: 'Uma câmera mais suave',
        body: [
          '- A câmera agora desliza de uma coisa para a próxima (um tiro, uma explosão, o próximo turno) em vez de pular, então fica mais fácil acompanhar o que está acontecendo.',
          '- Armas que se dividem em vários pedaços: a câmera segue o grupo todo, ou um pedaço até o fim, em vez de pular de um para outro.',
        ],
      },
      de: {
        title: 'Eine ruhigere Kamera',
        body: [
          '- Die Kamera gleitet jetzt von einem Geschehen zum nächsten (ein Schuss, eine Explosion, der nächste Zug), statt dorthin zu springen. So lässt sich leichter verfolgen, was passiert.',
          '- Waffen, die in mehrere Teile zerfallen: Die Kamera folgt der ganzen Gruppe oder einem Teil bis zum Ende, statt zwischen ihnen hin und her zu springen.',
        ],
      },
      fr: {
        title: 'Une caméra plus fluide',
        body: [
          '- La caméra glisse maintenant d’une action à la suivante (un tir, une explosion, le tour suivant) au lieu d’y sauter : on suit plus facilement ce qui se passe.',
          '- Armes qui se divisent en plusieurs morceaux : la caméra suit tout le groupe, ou un morceau jusqu’au bout, au lieu de sauter de l’un à l’autre.',
        ],
      },
      ja: {
        title: 'カメラがなめらかに',
        body: [
          '- カメラが次の出来事（ショット、爆発、次のターン）へ飛ぶのではなく、なめらかに移動するようになりました。何が起きているか追いやすくなります。',
          '- いくつかに分かれる武器：カメラが破片の間を行ったり来たりせず、まとまり全体か、ひとつの破片を最後まで追いかけます。',
        ],
      },
    },
  },
  {
    id: '2026-11-13-big-screens',
    date: '2026-11-13',
    kind: 'update',
    text: {
      en: {
        title: 'The menu fits big screens',
        body: ['- Fixed: on big computer screens, the bottom of the lobby (the Controls button and the cards’ edges) could run off the screen. The menu now grows only as far as the screen’s height has room for.'],
      },
      es: {
        title: 'El menú cabe en pantallas grandes',
        body: ['- Arreglado: en pantallas de ordenador grandes, la parte de abajo de la sala (el botón Controles y el borde de las tarjetas) podía salirse de la pantalla. Ahora el menú solo crece hasta donde cabe en la altura de la pantalla.'],
      },
      'pt-BR': {
        title: 'O menu cabe em telas grandes',
        body: ['- Corrigido: em telas grandes de computador, a parte de baixo do lobby (o botão Controles e a borda dos cartões) podia sair da tela. Agora o menu só cresce até onde cabe na altura da tela.'],
      },
      de: {
        title: 'Das Menü passt auf große Bildschirme',
        body: ['- Behoben: Auf großen Computerbildschirmen konnte der untere Teil der Lobby (die Taste Steuerung und die Ränder der Karten) über den Bildschirm hinausragen. Das Menü wächst jetzt nur noch so weit, wie die Höhe des Bildschirms Platz bietet.'],
      },
      fr: {
        title: 'Le menu tient sur les grands écrans',
        body: ['- Corrigé : sur les grands écrans d’ordinateur, le bas du lobby (le bouton Commandes et le bord des cartes) pouvait dépasser de l’écran. Le menu ne grandit plus que dans la limite de la hauteur de l’écran.'],
      },
      ja: {
        title: '大きな画面でもメニューが収まるように',
        body: ['- 修正：大きなパソコンの画面で、ロビーの下の部分（「操作」ボタンやカードの端）が画面からはみ出すことがある問題。メニューは画面の高さに収まる大きさまでしか拡大しなくなりました。'],
      },
    },
  },
  {
    id: '2026-12-01-launch',
    date: '2026-12-01',
    kind: 'coming',
    stage: 'now',
    text: {
      en: {
        title: 'New launch day: 1 December',
        body: [
          'We’re taking a few more weeks to polish things: TardiGeddon now opens to everyone on 1 December, in your browser, and as apps for Android, iPhone and iPad.',
          '- Make an account by 30 November to get the Founder pack.',
          '- The first 1,000 players also get the Early bird pack.',
        ],
      },
      es: {
        title: 'Nuevo día de lanzamiento: 1 de diciembre',
        body: [
          'Nos tomamos unas semanas más para pulir detalles: TardiGeddon se abre a todo el mundo el 1 de diciembre, en tu navegador y como app para Android, iPhone y iPad.',
          '- Crea una cuenta antes del 30 de noviembre (incluido) para conseguir el Pack Fundador.',
          '- Los primeros 1000 jugadores también reciben el Pack Madrugador.',
        ],
      },
      'pt-BR': {
        title: 'Novo dia de lançamento: 1º de dezembro',
        body: [
          'Vamos levar mais algumas semanas para caprichar: o TardiGeddon abre para todos em 1º de dezembro, no seu navegador e como app para Android, iPhone e iPad.',
          '- Crie uma conta até 30 de novembro para ganhar o Pacote Fundador.',
          '- Os primeiros 1.000 jogadores também ganham o Pacote Madrugador.',
        ],
      },
      de: {
        title: 'Neuer Starttag: 1. Dezember',
        body: [
          'Wir nehmen uns noch ein paar Wochen zum Feinschliff: TardiGeddon startet am 1. Dezember für alle, im Browser und als App für Android, iPhone und iPad.',
          '- Erstelle bis zum 30. November ein Konto, um das Gründerpaket zu bekommen.',
          '- Die ersten 1.000 Spieler bekommen außerdem das Frühaufsteher-Paket.',
        ],
      },
      fr: {
        title: 'Nouveau jour de lancement : 1er décembre',
        body: [
          'On prend quelques semaines de plus pour peaufiner : TardiGeddon ouvre à tout le monde le 1er décembre, dans ton navigateur, et en appli pour Android, iPhone et iPad.',
          '- Crée un compte d’ici le 30 novembre pour obtenir le Pack Fondateur.',
          '- Les 1 000 premiers joueurs reçoivent aussi le Pack Lève-tôt.',
        ],
      },
      ja: {
        title: '新しいリリース日：12月1日',
        body: [
          '仕上げのため、もう数週間いただきます。TardiGeddonは12月1日に一般公開。ブラウザでも、Android・iPhone・iPadのアプリでも遊べます。',
          '- 11月30日までにアカウントを作ると、ファウンダーパックがもらえます。',
          '- 最初の1,000人には、アーリーバードパックもプレゼント。',
        ],
      },
    },
  },
  {
    id: '2026-10-28-cpu-sky',
    date: '2026-10-28',
    kind: 'update',
    text: {
      en: {
        title: 'A fairer CPU, a spooky sky and some fixes',
        body: [
          '- The CPU takes its time like a person: it looks around, then picks a weapon, aims and fires.',
          '- Normal is a closer fight: no more wild misses, and it uses the Fire Punch when you’re right next to it.',
          '- Spooky season: bats and leaves drift across the menu’s sky.',
          '- Fixed: a tardigrade wedged between two bits of land no longer hangs in the air and stops the game.',
          '- Fixed: tardigrades at the edge of the screen no longer hide under the touch buttons.',
        ],
      },
      es: {
        title: 'Una CPU más justa, un cielo de miedo y algunos arreglos',
        body: [
          '- La CPU se toma su tiempo como una persona: mira alrededor, elige un arma, apunta y dispara.',
          '- En Normal la pelea es más reñida: se acabaron los fallos absurdos, y usa el Puñetazo de Fuego cuando estás justo a su lado.',
          '- Temporada de sustos: murciélagos y hojas cruzan el cielo del menú.',
          '- Arreglado: un tardígrado atascado entre dos trozos de tierra ya no se queda flotando y no detiene la partida.',
          '- Arreglado: los tardígrados en el borde de la pantalla ya no se esconden bajo los botones táctiles.',
        ],
      },
      'pt-BR': {
        title: 'Uma CPU mais justa, um céu assustador e algumas correções',
        body: [
          '- A CPU leva o seu tempo, como uma pessoa: olha em volta, escolhe uma arma, mira e atira.',
          '- No Normal a luta é mais equilibrada: chega de erros absurdos, e ela usa o Soco de Fogo quando você está bem do lado.',
          '- Temporada assustadora: morcegos e folhas passam pelo céu do menu.',
          '- Corrigido: um tardígrado preso entre dois pedaços de terra não fica mais flutuando e travando o jogo.',
          '- Corrigido: tardígrados na beira da tela não ficam mais escondidos atrás dos botões de toque.',
        ],
      },
      de: {
        title: 'Eine fairere CPU, ein gruseliger Himmel und ein paar Korrekturen',
        body: [
          '- Die CPU lässt sich Zeit wie ein Mensch: Sie schaut sich um, wählt dann eine Waffe, zielt und schießt.',
          '- Normal ist ein knapperer Kampf: keine wilden Fehlschüsse mehr, und sie setzt die Feuerfaust ein, wenn du direkt neben ihr stehst.',
          '- Gruselzeit: Fledermäuse und Blätter ziehen über den Himmel im Menü.',
          '- Behoben: Ein Bärtierchen, das zwischen zwei Landstücken klemmt, hängt nicht mehr in der Luft und hält das Spiel nicht mehr an.',
          '- Behoben: Bärtierchen am Bildschirmrand verstecken sich nicht mehr unter den Touch-Tasten.',
        ],
      },
      fr: {
        title: 'Un CPU plus juste, un ciel qui fait peur et quelques corrections',
        body: [
          '- Le CPU prend son temps comme une vraie personne : il regarde autour de lui, puis choisit une arme, vise et tire.',
          '- En Normal, le combat est plus serré : fini les tirs complètement ratés, et il utilise le Poing de feu quand tu es juste à côté.',
          '- La saison de la frousse : des chauves-souris et des feuilles traversent le ciel du menu.',
          '- Corrigé : un tardigrade coincé entre deux bouts de terrain ne reste plus suspendu en l’air en bloquant la partie.',
          '- Corrigé : les tardigrades au bord de l’écran ne se cachent plus sous les boutons tactiles.',
        ],
      },
      ja: {
        title: 'もっとフェアなCPU、こわい空、いくつかの修正',
        body: [
          '- CPUが人間のように時間をかけるようになりました。まわりを見てから、武器を選び、狙って撃ちます。',
          '- ノーマルはより接戦に。大はずれがなくなり、すぐ隣にいるとファイアパンチを使ってきます。',
          '- ハロウィンの季節：メニューの空にコウモリと落ち葉が舞います。',
          '- 修正：2つの地面のあいだに挟まったクマムシが、空中で止まってゲームが進まなくなる問題。',
          '- 修正：画面の端にいるクマムシが、タッチボタンの下に隠れてしまう問題。',
        ],
      },
    },
  },
  {
    id: '2026-10-25-rope-race',
    date: '2026-10-25',
    kind: 'update',
    text: {
      en: {
        title: 'Rope Race courses, a tidier weapons panel and more help',
        body: [
          '- Rope Race: real courses you can finish, with a different mix of easy and hard parts every time.',
          '- The weapons panel is in sections: thrown, shots and close up, drop and run, from the sky, getting about, and superweapons.',
          '- New power bar options for learning: slower charging, or a bar that goes back down.',
          '- More help during a match, with a switch in Settings to turn it off.',
          '- Tutorial: you always take the first turn, and you come straight back if you’re popped.',
        ],
      },
      es: {
        title: 'Recorridos de Carrera de Cuerda, un panel de armas más ordenado y más ayuda',
        body: [
          '- Carrera de Cuerda: recorridos de verdad que puedes terminar, con una mezcla distinta de partes fáciles y difíciles cada vez.',
          '- El panel de armas va por secciones: lanzadas, disparos y cuerpo a cuerpo, soltar y correr, desde el cielo, moverse y superarmas.',
          '- Nuevas opciones de la barra de potencia para aprender: carga más lenta, o una barra que vuelve a bajar.',
          '- Más ayuda durante la partida, con un interruptor en Ajustes para quitarla.',
          '- Tutorial: siempre juegas el primer turno, y vuelves enseguida si te revientan.',
        ],
      },
      'pt-BR': {
        title: 'Percursos de Corrida de Corda, um painel de armas mais organizado e mais ajuda',
        body: [
          '- Corrida de Corda: percursos de verdade que dá para terminar, com uma mistura diferente de partes fáceis e difíceis a cada vez.',
          '- O painel de armas agora tem seções: arremessadas, tiros e corpo a corpo, soltar e correr, do céu, locomoção e superarmas.',
          '- Novas opções da barra de força para aprender: carga mais lenta, ou uma barra que volta a descer.',
          '- Mais ajuda durante a partida, com uma opção em Ajustes para desligar.',
          '- Tutorial: você sempre joga o primeiro turno, e volta na hora se for estourado.',
        ],
      },
      de: {
        title: 'Seilrennen-Strecken, ein aufgeräumteres Waffenmenü und mehr Hilfe',
        body: [
          '- Seilrennen: echte Strecken, die man schaffen kann, jedes Mal mit einer anderen Mischung aus leichten und schweren Stellen.',
          '- Das Waffenmenü ist in Abschnitte geteilt: Wurfwaffen, Schüsse und Nahkampf, Ablegen und Weglaufen, vom Himmel, Fortbewegung und Superwaffen.',
          '- Neue Optionen für die Kraftanzeige zum Lernen: langsameres Aufladen oder eine Anzeige, die wieder runtergeht.',
          '- Mehr Hilfe während des Spiels, mit einem Schalter in den Einstellungen zum Ausschalten.',
          '- Tutorial: Du hast immer den ersten Zug und bist sofort wieder da, wenn du zerplatzt.',
        ],
      },
      fr: {
        title: 'Des parcours de Course à la corde, un panneau d’armes mieux rangé et plus d’aide',
        body: [
          '- Course à la corde : de vrais parcours que l’on peut finir, avec un mélange différent de passages faciles et difficiles à chaque fois.',
          '- Le panneau d’armes est rangé par sections : lancées, tirs et corps à corps, poser et fuir, venues du ciel, se déplacer, et superarmes.',
          '- Nouvelles options de la barre de puissance pour apprendre : une charge plus lente, ou une barre qui redescend.',
          '- Plus d’aide pendant la partie, avec un interrupteur dans les Paramètres pour la couper.',
          '- Tutoriel : tu joues toujours le premier tour, et tu reviens tout de suite si tu éclates.',
        ],
      },
      ja: {
        title: 'ロープレースのコース、整理された武器パネル、ヘルプの追加',
        body: [
          '- ロープレース：ちゃんとゴールできるコースに。やさしい所とむずかしい所の組み合わせが毎回変わります。',
          '- 武器パネルをセクションに分けました：投げる、撃つ・近接、置いて逃げる、空から、移動、スーパーウェポン。',
          '- 練習向けのパワーバー設定を追加：ゆっくりためる、または上がったら下がるバー。',
          '- 試合中のヘルプを増やしました。設定でオフにできます。',
          '- チュートリアル：必ず自分が先攻になり、やられてもすぐに戻ってきます。',
        ],
      },
    },
  },
];
