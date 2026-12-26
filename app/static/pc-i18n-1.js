/* Etappe 1: Kopfzeile, Konto, Handeln, Positionen und Verlauf. Reihenfolge: de|en|ru|es|zh|ar|fr|tr|it|pt|ro|pl */
window.PC_ROWS=(window.PC_ROWS||[]).concat(`
Demo-Konto|Demo account|Демо-счёт|Cuenta demo|模拟账户|حساب تجريبي|Compte démo|Demo hesap|Conto demo|Conta demo|Cont demo|Konto demo
Hauptkonto|Main account|Основной счёт|Cuenta principal|主账户|الحساب الرئيسي|Compte principal|Ana hesap|Conto principale|Conta principal|Cont principal|Konto główne
{}er-Team KI|AI team of {}|Команда ИИ из {}|Equipo IA de {}|{}人AI团队|فريق ذكاء اصطناعي من {}|Équipe IA de {}|{} kişilik YZ ekibi|Team IA di {}|Equipa de IA de {}|Echipa IA de {}|Zespół AI ({})
Agenten-Scan|Agent scan|Скан агентов|Escaneo de agentes|智能体扫描|فحص الوكلاء|Scan des agents|Ajan taraması|Scansione agenti|Análise dos agentes|Scanare agenți|Skan agentów
Zeitebenen|Timeframes|Таймфреймы|Temporalidades|时间周期|الأطر الزمنية|Unités de temps|Zaman dilimleri|Timeframe|Intervalos|Intervale de timp|Interwały
Kaufen|Buy|Купить|Comprar|买入|شراء|Acheter|Al|Compra|Comprar|Cumpără|Kup
Verkaufen|Sell|Продать|Vender|卖出|بيع|Vendre|Sat|Vendi|Vender|Vinde|Sprzedaj
Neutral|Neutral|Нейтрально|Neutral|中性|محايد|Neutre|Nötr|Neutrale|Neutro|Neutru|Neutralny
{} Min|{} min|{} мин|{} min|{}分钟|{} دقيقة|{} min|{} dk|{} min|{} min|{} min|{} min
{} Std|{} h|{} ч|{} h|{}小时|{} ساعة|{} h|{} sa|{} h|{} h|{} h|{} godz.
{} Tag|{} day|{} день|{} día|{}天|{} يوم|{} jour|{} gün|{} giorno|{} dia|{} zi|{} dzień
{} Woche|{} week|{} неделя|{} semana|{}周|{} أسبوع|{} semaine|{} hafta|{} settimana|{} semana|{} săptămână|{} tydzień
{} Min: Kaufen|{} min: Buy|{} мин: покупка|{} min: comprar|{}分钟：买入|{} دقيقة: شراء|{} min : achat|{} dk: Al|{} min: compra|{} min: comprar|{} min: cumpără|{} min: kup
{} Min: Neutral|{} min: Neutral|{} мин: нейтрально|{} min: neutral|{}分钟：中性|{} دقيقة: محايد|{} min : neutre|{} dk: Nötr|{} min: neutrale|{} min: neutro|{} min: neutru|{} min: neutralnie
{} Std: Kaufen|{} h: Buy|{} ч: покупка|{} h: comprar|{}小时：买入|{} ساعة: شراء|{} h : achat|{} sa: Al|{} h: compra|{} h: comprar|{} h: cumpără|{} godz.: kup
{} Tag: Kaufen|{} day: Buy|{} день: покупка|{} día: comprar|{}天：买入|{} يوم: شراء|{} jour : achat|{} gün: Al|{} giorno: compra|{} dia: comprar|{} zi: cumpără|{} dzień: kup
{} Woche: Verkaufen|{} week: Sell|{} неделя: продажа|{} semana: vender|{}周：卖出|{} أسبوع: بيع|{} semaine : vente|{} hafta: Sat|{} settimana: vendi|{} semana: vender|{} săptămână: vinde|{} tydzień: sprzedaj
Kontostand|Balance|Баланс|Saldo|账户余额|الرصيد|Solde|Bakiye|Saldo|Saldo|Sold|Saldo
Offenes G/V|Open P/L|Открытый П/У|G/P abierta|浮动盈亏|الربح/الخسارة المفتوحة|G/P latent|Açık K/Z|P/L aperto|L/P em aberto|P/P deschis|Otwarty Z/S
Heute G/V|Today P/L|П/У за сегодня|G/P de hoy|今日盈亏|ربح/خسارة اليوم|G/P du jour|Bugünkü K/Z|P/L di oggi|L/P de hoje|P/P azi|Dzisiejszy Z/S
Long {} von {} grün|Long {} of {} green|Лонг: {} из {} зелёные|Long {} de {} en verde|做多：{}/{}绿色|شراء: {} من {} أخضر|Long {} sur {} au vert|Long {}/{} yeşil|Long {} su {} verdi|Long {} de {} verdes|Long {} din {} verzi|Long {} z {} zielonych
stark · Long suchen|strong · look for longs|сильно · искать лонг|fuerte · buscar largos|强势 · 寻找做多|قوي · ابحث عن شراء|fort · chercher des longs|güçlü · long ara|forte · cercare long|forte · procurar longs|puternic · caută long|mocny · szukaj longów
bereit|ready|готово|listo|就绪|جاهز|prêt|hazır|pronto|pronto|gata|gotowe
Playbook aus: Die Agenten urteilen selbst|Playbook off: the agents decide on their own|Плейбук выключен: агенты решают сами|Playbook desactivado: los agentes deciden solos|策略手册关闭：智能体自行判断|دليل الخطط متوقف: الوكلاء يقررون بأنفسهم|Playbook désactivé : les agents jugent seuls|Oyun planı kapalı: ajanlar kendileri karar verir|Playbook spento: gli agenti decidono da soli|Playbook desligado: os agentes decidem sozinhos|Playbook oprit: agenții decid singuri|Playbook wyłączony: agenci oceniają sami
Dunkelgrau|Dark gray|Тёмно-серый|Gris oscuro|深灰|رمادي داكن|Gris foncé|Koyu gri|Grigio scuro|Cinzento escuro|Gri închis|Ciemnoszary
↻ Neustart|↻ Restart|↻ Перезапуск|↻ Reiniciar|↻ 重启|↻ إعادة تشغيل|↻ Redémarrer|↻ Yeniden başlat|↻ Riavvia|↻ Reiniciar|↻ Repornire|↻ Restart
⏻ Beenden|⏻ Shut down|⏻ Выключить|⏻ Cerrar|⏻ 退出|⏻ إنهاء|⏻ Quitter|⏻ Kapat|⏻ Chiudi|⏻ Encerrar|⏻ Închide|⏻ Zakończ
Mehr ▾|More ▾|Ещё ▾|Más ▾|更多 ▾|المزيد ▾|Plus ▾|Daha ▾|Altro ▾|Mais ▾|Mai mult ▾|Więcej ▾
Startet das Büro neu (z. B. nach einer Verbesserung). Offene Positionen bleiben erhalten.|Restarts the office (e.g. after an improvement). Open positions are kept.|Перезапускает офис (например, после улучшения). Открытые позиции сохраняются.|Reinicia la oficina (p. ej., tras una mejora). Las posiciones abiertas se mantienen.|重启办公室（例如改进之后）。持仓保留。|يعيد تشغيل المكتب (مثلاً بعد تحسين). تبقى الصفقات المفتوحة.|Redémarre le bureau (p. ex. après une amélioration). Les positions ouvertes sont conservées.|Ofisi yeniden başlatır (örn. bir iyileştirmeden sonra). Açık pozisyonlar korunur.|Riavvia l'ufficio (es. dopo un miglioramento). Le posizioni aperte restano.|Reinicia o escritório (p. ex., após uma melhoria). As posições abertas mantêm-se.|Repornește biroul (de ex. după o îmbunătățire). Pozițiile deschise rămân.|Uruchamia biuro ponownie (np. po ulepszeniu). Otwarte pozycje zostają.
Beendet das Büro. Solange es aus ist, werden Stop-Loss und Take-Profit nicht überwacht.|Shuts down the office. While it is off, stop-loss and take-profit are not monitored.|Выключает офис. Пока он выключен, стоп-лосс и тейк-профит не отслеживаются.|Cierra la oficina. Mientras está apagada, no se vigilan el stop-loss ni el take-profit.|关闭办公室。关闭期间不监控止损和止盈。|يوقف المكتب. أثناء إيقافه لا تتم مراقبة وقف الخسارة وجني الأرباح.|Arrête le bureau. Tant qu'il est arrêté, le stop-loss et le take-profit ne sont pas surveillés.|Ofisi kapatır. Kapalıyken stop-loss ve take-profit izlenmez.|Chiude l'ufficio. Finché è spento, stop-loss e take-profit non sono controllati.|Encerra o escritório. Enquanto estiver desligado, o stop-loss e o take-profit não são vigiados.|Închide biroul. Cât este oprit, stop-loss și take-profit nu sunt monitorizate.|Wyłącza biuro. Gdy jest wyłączone, stop-loss i take-profit nie są pilnowane.
Mein TradingView-Chart (automatisch)|My TradingView chart (automatic)|Мой график TradingView (автоматически)|Mi gráfico de TradingView (automático)|我的TradingView图表（自动）|مخططي في TradingView (تلقائي)|Mon graphique TradingView (automatique)|TradingView grafiğim (otomatik)|Il mio grafico TradingView (automatico)|O meu gráfico TradingView (automático)|Graficul meu TradingView (automat)|Mój wykres TradingView (automatycznie)
Rohöl (CL)|Crude oil (CL)|Нефть (CL)|Petróleo crudo (CL)|原油 (CL)|النفط الخام (CL)|Pétrole brut (CL)|Ham petrol (CL)|Petrolio greggio (CL)|Petróleo bruto (CL)|Țiței (CL)|Ropa naftowa (CL)
Erdgas (NG)|Natural gas (NG)|Природный газ (NG)|Gas natural (NG)|天然气 (NG)|الغاز الطبيعي (NG)|Gaz naturel (NG)|Doğal gaz (NG)|Gas naturale (NG)|Gás natural (NG)|Gaz natural (NG)|Gaz ziemny (NG)
Gold Spot (XAUUSD)|Spot gold (XAUUSD)|Золото спот (XAUUSD)|Oro al contado (XAUUSD)|现货黄金 (XAUUSD)|الذهب الفوري (XAUUSD)|Or au comptant (XAUUSD)|Spot altın (XAUUSD)|Oro spot (XAUUSD)|Ouro à vista (XAUUSD)|Aur spot (XAUUSD)|Złoto spot (XAUUSD)
Silber Spot (XAGUSD)|Spot silver (XAGUSD)|Серебро спот (XAGUSD)|Plata al contado (XAGUSD)|现货白银 (XAGUSD)|الفضة الفورية (XAGUSD)|Argent au comptant (XAGUSD)|Spot gümüş (XAGUSD)|Argento spot (XAGUSD)|Prata à vista (XAGUSD)|Argint spot (XAGUSD)|Srebro spot (XAGUSD)
Verkauf|Sell|Продажа|Venta|卖出|بيع|Vente|Satış|Vendita|Venda|Vânzare|Sprzedaż
Kauf|Buy|Покупка|Compra|买入|شراء|Achat|Alış|Acquisto|Compra|Cumpărare|Kupno
Spread {} ({} Ticks)|Spread {} ({} ticks)|Спред {} ({} тиков)|Spread {} ({} ticks)|点差 {}（{}跳）|الفارق {} ({} نقطة)|Spread {} ({} ticks)|Spread {} ({} tick)|Spread {} ({} tick)|Spread {} ({} ticks)|Spread {} ({} ticks)|Spread {} ({} ticków)
Markt|Market|Рынок|Mercado|市价|السوق|Marché|Piyasa|Mercato|Mercado|Piață|Rynek
Preis|Price|Цена|Precio|价格|السعر|Prix|Fiyat|Prezzo|Preço|Preț|Cena
Einheiten|Units|Единицы|Unidades|单位|الوحدات|Unités|Birim|Unità|Unidades|Unități|Jednostki
(Coins)|(coins)|(монеты)|(monedas)|（币）|(عملات)|(coins)|(coin)|(coin)|(moedas)|(monede)|(monety)
{} Coins|{} coins|{} монет|{} monedas|{}枚币|{} عملة|{} coins|{} coin|{} coin|{} moedas|{} monede|{} monet
Nötige Margin|Required margin|Требуемая маржа|Margen requerido|所需保证金|الهامش المطلوب|Marge requise|Gerekli teminat|Margine richiesto|Margem necessária|Marjă necesară|Wymagany depozyt
Verfügbare Margin|Available margin|Доступная маржа|Margen disponible|可用保证金|الهامش المتاح|Marge disponible|Kullanılabilir teminat|Margine disponibile|Margem disponível|Marjă disponibilă|Dostępny depozyt
Höchstens möglich|Maximum possible|Максимум|Máximo posible|最多可开|الحد الأقصى الممكن|Maximum possible|En fazla mümkün|Massimo possibile|Máximo possível|Maxim posibil|Maksymalnie
Margin: Hebel {}|Margin: leverage {}|Маржа: плечо {}|Margen: apalancamiento {}|保证金：杠杆 {}|الهامش: الرافعة {}|Marge : levier {}|Teminat: kaldıraç {}|Margine: leva {}|Margem: alavancagem {}|Marjă: efect de levier {}|Depozyt: dźwignia {}
Tick-Wert|Tick value|Стоимость тика|Valor del tick|每跳价值|قيمة النقطة|Valeur du tick|Tick değeri|Valore del tick|Valor do tick|Valoarea tick-ului|Wartość ticka
Gewinn bei Take-Profit|Profit at take-profit|Прибыль по тейк-профиту|Ganancia en take-profit|止盈时盈利|الربح عند جني الأرباح|Gain au take-profit|Take-profit kârı|Profitto al take-profit|Lucro no take-profit|Profit la take-profit|Zysk na take-profit
Take-Profit in Stufen aufteilen (bis {})|Split take-profit into levels (up to {})|Разделить тейк-профит на уровни (до {})|Dividir el take-profit en niveles (hasta {})|分级止盈（最多{}级）|تقسيم جني الأرباح إلى مستويات (حتى {})|Répartir le take-profit en paliers (jusqu'à {})|Take-profit'i kademelere böl (en fazla {})|Dividi il take-profit in livelli (fino a {})|Dividir o take-profit em níveis (até {})|Împarte take-profit în niveluri (până la {})|Podziel take-profit na poziomy (do {})
Risiko bei Stop-Loss|Risk at stop-loss|Риск по стоп-лоссу|Riesgo en stop-loss|止损风险|المخاطرة عند وقف الخسارة|Risque au stop-loss|Stop-loss riski|Rischio allo stop-loss|Risco no stop-loss|Risc la stop-loss|Ryzyko na stop-loss
CRV (Chance zu Risiko)|R/R (reward to risk)|R/R (прибыль к риску)|R/R (beneficio/riesgo)|盈亏比|العائد إلى المخاطرة|R/R (gain/risque)|R/R (kazanç/risk)|R/R (rendimento/rischio)|R/R (retorno/risco)|R/R (câștig/risc)|R/R (zysk do ryzyka)
CRV|R/R|R/R|R/R|盈亏比|ع/م|R/R|R/R|R/R|R/R|R/R|R/R
Vorlagen ▾|Presets ▾|Шаблоны ▾|Plantillas ▾|模板 ▾|القوالب ▾|Modèles ▾|Şablonlar ▾|Modelli ▾|Modelos ▾|Șabloane ▾|Szablony ▾
Name|Name|Название|Nombre|名称|الاسم|Nom|Ad|Nome|Nome|Nume|Nazwa
Kauf bestätigen|Confirm buy|Подтвердить покупку|Confirmar compra|确认买入|تأكيد الشراء|Confirmer l'achat|Alışı onayla|Conferma acquisto|Confirmar compra|Confirmă cumpărarea|Potwierdź kupno
Verkauf bestätigen|Confirm sell|Подтвердить продажу|Confirmar venta|确认卖出|تأكيد البيع|Confirmer la vente|Satışı onayla|Conferma vendita|Confirmar venda|Confirmă vânzarea|Potwierdź sprzedaż
Break-Even|Break-even|Безубыток|Break-even|保本|نقطة التعادل|Seuil de rentabilité|Başa baş|Pareggio|Break-even|Break-even|Break-even
{} % schließen|Close {} %|Закрыть {} %|Cerrar {} %|平仓 {}%|إغلاق {} %|Fermer {} %|%{} kapat|Chiudi {} %|Fechar {} %|Închide {} %|Zamknij {} %
Alle schließen|Close all|Закрыть всё|Cerrar todo|全部平仓|إغلاق الكل|Tout fermer|Tümünü kapat|Chiudi tutto|Fechar tudo|Închide tot|Zamknij wszystko
Schließt die Hälfte jeder offenen Position DIESES Marktes.|Closes half of every open position of THIS market.|Закрывает половину каждой открытой позиции ЭТОГО рынка.|Cierra la mitad de cada posición abierta de ESTE mercado.|平掉本市场每个持仓的一半。|يغلق نصف كل صفقة مفتوحة في هذا السوق.|Ferme la moitié de chaque position ouverte de CE marché.|BU piyasadaki her açık pozisyonun yarısını kapatır.|Chiude metà di ogni posizione aperta di QUESTO mercato.|Fecha metade de cada posição aberta DESTE mercado.|Închide jumătate din fiecare poziție deschisă a ACESTEI piețe.|Zamyka połowę każdej otwartej pozycji TEGO rynku.
Schließt alle offenen Positionen aller Märkte.|Closes all open positions of all markets.|Закрывает все открытые позиции всех рынков.|Cierra todas las posiciones abiertas de todos los mercados.|平掉所有市场的全部持仓。|يغلق كل الصفقات المفتوحة في جميع الأسواق.|Ferme toutes les positions ouvertes de tous les marchés.|Tüm piyasalardaki tüm açık pozisyonları kapatır.|Chiude tutte le posizioni aperte di tutti i mercati.|Fecha todas as posições abertas de todos os mercados.|Închide toate pozițiile deschise din toate piețele.|Zamyka wszystkie otwarte pozycje na wszystkich rynkach.
Trailing Stop|Trailing stop|Трейлинг-стоп|Trailing stop|跟踪止损|وقف متحرك|Stop suiveur|İz süren stop|Trailing stop|Trailing stop|Trailing stop|Trailing stop
aus|off|выкл.|desactivado|关|متوقف|désactivé|kapalı|spento|desligado|oprit|wył.
Aus|Off|Выкл.|Desactivado|关|متوقف|Désactivé|Kapalı|Spento|Desligado|Oprit|Wył.
Konto|Account|Счёт|Cuenta|账户|الحساب|Compte|Hesap|Conto|Conta|Cont|Konto
· Spielgeld, keine Verbindung zu einem Broker|· play money, not connected to any broker|· игровые деньги, без связи с брокером|· dinero ficticio, sin conexión con ningún bróker|· 虚拟资金，不连接任何经纪商|· أموال افتراضية، دون اتصال بأي وسيط|· argent fictif, aucune connexion à un courtier|· sanal para, hiçbir aracı kuruma bağlı değil|· denaro virtuale, nessun collegamento a un broker|· dinheiro fictício, sem ligação a nenhuma corretora|· bani virtuali, fără legătură cu un broker|· pieniądze wirtualne, bez połączenia z brokerem
Demo|Demo|Демо|Demo|模拟|تجريبي|Démo|Demo|Demo|Demo|Demo|Demo
Echt|Real|Реальный|Real|真实|حقيقي|Réel|Gerçek|Reale|Real|Real|Prawdziwy
Playbook aus|Playbook off|Плейбук выкл.|Playbook desactivado|手册关闭|الدليل متوقف|Playbook désactivé|Oyun planı kapalı|Playbook spento|Playbook desligado|Playbook oprit|Playbook wył.
Playbook an|Playbook on|Плейбук вкл.|Playbook activado|手册开启|الدليل مفعّل|Playbook activé|Oyun planı açık|Playbook acceso|Playbook ligado|Playbook pornit|Playbook wł.
Team|Team|Команда|Equipo|团队|الفريق|Équipe|Ekip|Team|Equipa|Echipă|Zespół
⚙ Team-Einstellungen|⚙ Team settings|⚙ Настройки команды|⚙ Ajustes del equipo|⚙ 团队设置|⚙ إعدادات الفريق|⚙ Réglages de l'équipe|⚙ Ekip ayarları|⚙ Impostazioni team|⚙ Definições da equipa|⚙ Setări echipă|⚙ Ustawienia zespołu
Positionen und Verlauf ↓|Positions and history ↓|Позиции и история ↓|Posiciones e historial ↓|持仓与历史 ↓|الصفقات والسجل ↓|Positions et historique ↓|Pozisyonlar ve geçmiş ↓|Posizioni e storico ↓|Posições e histórico ↓|Poziții și istoric ↓|Pozycje i historia ↓
🧾 Orderfeld|🧾 Order panel|🧾 Панель ордеров|🧾 Panel de órdenes|🧾 下单面板|🧾 لوحة الأوامر|🧾 Panneau d'ordres|🧾 Emir paneli|🧾 Pannello ordini|🧾 Painel de ordens|🧾 Panou ordine|🧾 Panel zleceń
Vollbild|Full screen|Во весь экран|Pantalla completa|全屏|ملء الشاشة|Plein écran|Tam ekran|Schermo intero|Ecrã inteiro|Ecran complet|Pełny ekran
Werkzeuge|Tools|Инструменты|Herramientas|工具|الأدوات|Outils|Araçlar|Strumenti|Ferramentas|Unelte|Narzędzia
Sessions|Sessions|Сессии|Sesiones|交易时段|الجلسات|Séances|Seanslar|Sessioni|Sessões|Sesiuni|Sesje
Nur mit Wolke|Only with cloud|Только с облаком|Solo con nube|仅顺云|مع السحابة فقط|Seulement avec le nuage|Yalnızca bulutla|Solo con nuvola|Só com nuvem|Doar cu norul|Tylko z chmurą
Ton|Sound|Звук|Sonido|声音|الصوت|Son|Ses|Suono|Som|Sunet|Dźwięk
Platz|Space|Место|Espacio|留白|المساحة|Espace|Alan|Spazio|Espaço|Spațiu|Miejsce
Zonen|Zones|Зоны|Zonas|区域|المناطق|Zones|Bölgeler|Zone|Zonas|Zone|Strefy
{}h-Zonen|{}h zones|Зоны {} ч|Zonas {} h|{}小时区域|مناطق {} ساعات|Zones {} h|{} saatlik bölgeler|Zone {} h|Zonas {} h|Zone {} h|Strefy {}h
Kerzen|Candles|Свечи|Velas|K线|الشموع|Bougies|Mumlar|Candele|Velas|Lumânări|Świece
Zeit-Kerzen|Time candles|Временные свечи|Velas de tiempo|周期K线|شموع زمنية|Bougies temporelles|Zaman mumları|Candele temporali|Velas de tempo|Lumânări de timp|Świece czasowe
{} Charts|{} charts|Графики: {}|{} gráficos|{}个图表|{} مخططات|{} graphiques|{} grafik|{} grafici|{} gráficos|{} grafice|{} wykresy
Folgt TradingView|Follows TradingView|Следует за TradingView|Sigue a TradingView|跟随TradingView|يتبع TradingView|Suit TradingView|TradingView'i izler|Segue TradingView|Segue o TradingView|Urmează TradingView|Śledzi TradingView
BE-Auto aus|Auto BE off|Авто-БУ выкл.|Auto BE desactivado|自动保本关|التعادل التلقائي متوقف|BE auto désactivé|Oto BE kapalı|BE auto spento|BE auto desligado|BE auto oprit|Auto BE wył.
Hoch/Tief|High/Low|Макс/мин|Máx/Mín|高/低|أعلى/أدنى|Haut/Bas|Tepe/Dip|Max/Min|Máx/Mín|Maxim/Minim|Max/Min
Futures-Niveaus|Futures levels|Уровни фьючерсов|Niveles de futuros|期货价位|مستويات العقود الآجلة|Niveaux des futures|Vadeli seviyeleri|Livelli futures|Níveis de futuros|Niveluri futures|Poziomy futures
Spot live|Spot live|Спот онлайн|Spot en vivo|现货实时|الفوري مباشر|Spot en direct|Spot canlı|Spot live|Spot ao vivo|Spot live|Spot na żywo
Mikro live|Micro live|Микро онлайн|Micro en vivo|微型实时|المصغّر مباشر|Micro en direct|Mikro canlı|Micro live|Micro ao vivo|Micro live|Mikro na żywo
Anzeige|View|Вид|Vista|显示|العرض|Affichage|Görünüm|Vista|Vista|Afișare|Widok
Positionen und Verlauf|Positions and history|Позиции и история|Posiciones e historial|持仓与历史|الصفقات والسجل|Positions et historique|Pozisyonlar ve geçmiş|Posizioni e storico|Posições e histórico|Poziții și istoric|Pozycje i historia
keine offene Position · {} Trades|no open position · {} trades|нет открытых позиций · сделок: {}|sin posiciones abiertas · {} operaciones|无持仓 · {}笔交易|لا توجد صفقة مفتوحة · {} صفقة|aucune position ouverte · {} trades|açık pozisyon yok · {} işlem|nessuna posizione aperta · {} operazioni|sem posições abertas · {} operações|nicio poziție deschisă · {} tranzacții|brak otwartej pozycji · transakcje: {}
Offene Positionen|Open positions|Открытые позиции|Posiciones abiertas|持仓|الصفقات المفتوحة|Positions ouvertes|Açık pozisyonlar|Posizioni aperte|Posições abertas|Poziții deschise|Otwarte pozycje
Alle offenen Positionen schließen|Close all open positions|Закрыть все открытые позиции|Cerrar todas las posiciones abiertas|平掉全部持仓|إغلاق كل الصفقات المفتوحة|Fermer toutes les positions ouvertes|Tüm açık pozisyonları kapat|Chiudi tutte le posizioni aperte|Fechar todas as posições abertas|Închide toate pozițiile deschise|Zamknij wszystkie otwarte pozycje
↑ Zurück zum Chart|↑ Back to chart|↑ Назад к графику|↑ Volver al gráfico|↑ 返回图表|↑ العودة إلى المخطط|↑ Retour au graphique|↑ Grafiğe dön|↑ Torna al grafico|↑ Voltar ao gráfico|↑ Înapoi la grafic|↑ Wróć do wykresu
Keine offene Position.|No open position.|Нет открытых позиций.|No hay posiciones abiertas.|暂无持仓。|لا توجد صفقة مفتوحة.|Aucune position ouverte.|Açık pozisyon yok.|Nessuna posizione aperta.|Sem posições abertas.|Nicio poziție deschisă.|Brak otwartej pozycji.
Verlauf|History|История|Historial|历史|السجل|Historique|Geçmiş|Storico|Histórico|Istoric|Historia
{} Trades · Trefferquote {} % · heute {}|{} trades · win rate {} % · today {}|Сделок: {} · успешных {} % · сегодня {}|{} operaciones · aciertos {} % · hoy {}|{}笔交易 · 胜率 {}% · 今日 {}|{} صفقة · نسبة النجاح {} % · اليوم {}|{} trades · réussite {} % · aujourd'hui {}|{} işlem · başarı %{} · bugün {}|{} operazioni · successo {} % · oggi {}|{} operações · acerto {} % · hoje {}|{} tranzacții · reușită {} % · azi {}|Transakcje: {} · skuteczność {} % · dziś {}
Eröffnet / Geschlossen|Opened / Closed|Открыто / Закрыто|Abierta / Cerrada|开仓 / 平仓|الفتح / الإغلاق|Ouverture / Clôture|Açılış / Kapanış|Aperta / Chiusa|Aberta / Fechada|Deschis / Închis|Otwarto / Zamknięto
Dauer|Duration|Длительность|Duración|持续时间|المدة|Durée|Süre|Durata|Duração|Durată|Czas trwania
Order|Order|Ордер|Orden|订单|الأمر|Ordre|Emir|Ordine|Ordem|Ordin|Zlecenie
Position|Position|Позиция|Posición|持仓|الصفقة|Position|Pozisyon|Posizione|Posição|Poziție|Pozycja
Menge|Size|Объём|Cantidad|数量|الكمية|Quantité|Miktar|Quantità|Quantidade|Cantitate|Ilość
Einstieg|Entry|Вход|Entrada|入场|الدخول|Entrée|Giriş|Ingresso|Entrada|Intrare|Wejście
Ausstieg|Exit|Выход|Salida|出场|الخروج|Sortie|Çıkış|Uscita|Saída|Ieșire|Wyjście
Punkte / Ticks|Points / Ticks|Пункты / тики|Puntos / Ticks|点 / 跳|النقاط|Points / Ticks|Puan / Tick|Punti / Tick|Pontos / Ticks|Puncte / Ticks|Punkty / Ticki
Grund|Reason|Причина|Motivo|原因|السبب|Motif|Neden|Motivo|Motivo|Motiv|Powód
Ergebnis|Result|Результат|Resultado|结果|النتيجة|Résultat|Sonuç|Risultato|Resultado|Rezultat|Wynik
Trades|Trades|Сделки|Operaciones|交易|الصفقات|Trades|İşlemler|Operazioni|Operações|Tranzacții|Transakcje
Tagesergebnis|Day result|Итог дня|Resultado del día|当日结果|نتيجة اليوم|Résultat du jour|Günün sonucu|Risultato del giorno|Resultado do dia|Rezultatul zilei|Wynik dnia
Trefferquote|Win rate|Доля успешных|Tasa de acierto|胜率|نسبة النجاح|Taux de réussite|Başarı oranı|Percentuale vincente|Taxa de acerto|Rată de reușită|Skuteczność
Im Plus|Winners|В плюсе|En positivo|盈利|رابحة|Gagnants|Kârda|In positivo|Positivas|Pe plus|Na plusie
Im Minus|Losers|В минусе|En negativo|亏损|خاسرة|Perdants|Zararda|In negativo|Negativas|Pe minus|Na minusie
Bei null|Flat|В ноль|En cero|持平|متعادلة|À zéro|Sıfırda|In pari|No zero|La zero|Na zero
Zeitrahmen|Timeframe|Таймфрейм|Temporalidad|周期|الإطار الزمني|Unité de temps|Zaman dilimi|Timeframe|Intervalo|Interval|Interwał
Deine Trades|Your trades|Ваши сделки|Tus operaciones|你的交易|صفقاتك|Vos trades|İşlemleriniz|Le tue operazioni|As suas operações|Tranzacțiile tale|Twoje transakcje
Gesamt|Total|Всего|Total|合计|الإجمالي|Total|Toplam|Totale|Total|Total|Razem
auf|open|открыт|abierto|开|مفتوح|ouvert|açık|aperto|aberto|deschis|otwarte
zu|closed|закрыт|cerrado|关|مغلق|fermé|kapalı|chiuso|fechado|închis|zamknięte
{} Sek|{} sec|{} сек|{} s|{}秒|{} ث|{} s|{} sn|{} s|{} s|{} s|{} s
{} Min {} Sek|{} min {} sec|{} мин {} сек|{} min {} s|{}分{}秒|{} د {} ث|{} min {} s|{} dk {} sn|{} min {} s|{} min {} s|{} min {} s|{} min {} s
{} Std {} Min|{} h {} min|{} ч {} мин|{} h {} min|{}小时{}分|{} س {} د|{} h {} min|{} sa {} dk|{} h {} min|{} h {} min|{} h {} min|{} godz. {} min
+{} Pkt|+{} pts|+{} п.|+{} pts|+{}点|+{} نقطة|+{} pts|+{} puan|+{} pt|+{} pts|+{} pct|+{} pkt
-{} Pkt|-{} pts|-{} п.|-{} pts|-{}点|-{} نقطة|-{} pts|-{} puan|-{} pt|-{} pts|-{} pct|-{} pkt
+{} Ticks|+{} ticks|+{} тиков|+{} ticks|+{}跳|+{} تك|+{} ticks|+{} tick|+{} tick|+{} ticks|+{} ticks|+{} ticków
-{} Ticks|-{} ticks|-{} тиков|-{} ticks|-{}跳|-{} تك|-{} ticks|-{} tick|-{} tick|-{} ticks|-{} ticks|-{} ticków
Manuell geschlossen|Closed manually|Закрыто вручную|Cerrada manualmente|手动平仓|أُغلقت يدويًا|Fermé manuellement|Elle kapatıldı|Chiusa manualmente|Fechada manualmente|Închisă manual|Zamknięta ręcznie
Alles geschlossen|All closed|Всё закрыто|Todo cerrado|全部已平|أُغلق الكل|Tout fermé|Tümü kapatıldı|Tutto chiuso|Tudo fechado|Totul închis|Wszystko zamknięte
Teilverkauf|Partial close|Частичное закрытие|Cierre parcial|部分平仓|إغلاق جزئي|Clôture partielle|Kısmi kapatma|Chiusura parziale|Fecho parcial|Închidere parțială|Częściowe zamknięcie
Mikro|Micro|Микро|Micro|微型|مصغّر|Micro|Mikro|Micro|Micro|Micro|Mikro
Mikros|Micros|Микро|Micros|微型合约|عقود مصغّرة|Micros|Mikrolar|Micro|Micros|Micro|Mikro
Mo., {}.|Mon {}.|пн, {}.|lun {}.|周一 {}.|الاثنين {}.|lun. {}.|Pzt {}.|lun {}.|seg. {}.|lun. {}.|pon. {}.
Di., {}.|Tue {}.|вт, {}.|mar {}.|周二 {}.|الثلاثاء {}.|mar. {}.|Sal {}.|mar {}.|ter. {}.|mar. {}.|wt. {}.
Mi., {}.|Wed {}.|ср, {}.|mié {}.|周三 {}.|الأربعاء {}.|mer. {}.|Çar {}.|mer {}.|qua. {}.|mie. {}.|śr. {}.
Do., {}.|Thu {}.|чт, {}.|jue {}.|周四 {}.|الخميس {}.|jeu. {}.|Per {}.|gio {}.|qui. {}.|joi {}.|czw. {}.
Fr., {}.|Fri {}.|пт, {}.|vie {}.|周五 {}.|الجمعة {}.|ven. {}.|Cum {}.|ven {}.|sex. {}.|vin. {}.|pt. {}.
Sa., {}.|Sat {}.|сб, {}.|sáb {}.|周六 {}.|السبت {}.|sam. {}.|Cmt {}.|sab {}.|sáb. {}.|sâm. {}.|sob. {}.
So., {}.|Sun {}.|вс, {}.|dom {}.|周日 {}.|الأحد {}.|dim. {}.|Paz {}.|dom {}.|dom. {}.|dum. {}.|niedz. {}.
Tag|Day|День|Día|日|يوم|Jour|Gün|Giorno|Dia|Zi|Dzień
Zeit|Time|Время|Tiempo|时间|الوقت|Temps|Zaman|Tempo|Tempo|Timp|Czas
`.trim().split("\n").map(z=>z.split("|")));
