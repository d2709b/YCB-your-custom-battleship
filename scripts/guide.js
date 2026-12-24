'use strict';

var F = require("your-custom-battleship/hub");

var bundle = F.bundle, logErr = F.logErr, onEvent = F.onEvent, safe = F.safe;

var MOD = "your-custom-battleship";
var BUTTON_NAME = "ycb-guide-button";
var BUTTON_SPRITE = MOD + "-guide-button";
var BUTTON_FRAME_GAP = 0;
var BUTTON_ICON_SIZE = 38;

// The guide is one page. The summary on top is always open; under it are tabs that fold and unfold. A word in blue is a link:
// a tap on it opens the tab it points to. The texts live in the bundle (ycb.guide.*) and use a small markup:
//   [accent]words[]     coloured words
//   ~tab|words~         a link to the tab (ship is the summary)
//   a line starting with "- " is a list item; lines are separated by a line break.
var SUMMARY_COLOR = "ffd37f";
var LINK_COLOR = "5aa0ff";

var TABS = [
    {id: "build", color: "5fe070"},
    {id: "engines", color: "ffa040"},
    {id: "landing", color: "5fe070"},
    {id: "autopilot", color: "b280ff"},
    {id: "modules", color: "b280ff"},
    {id: "magnets", color: "ffa040"},
    {id: "builder", color: "ffa040"},
    {id: "damage", color: "ff6060"}
];

// A character of a script that has no spaces between words: a line may break after any of them.
var CLOSING = "，。、；：！？）】》」』”’";   // these never start a line
var OPENING = "（【《「『“‘";                   // these never end a line

function pageWidth(){
    var w = 0;
    try{ w = F.uiWidth(); }catch(e){ w = 0; }
    if(!(w > 0)) w = Core.graphics.getWidth();
    return Math.max(240, Math.min(760, Math.floor(w * (w < 720 ? 0.92 : 0.7))));
}

function uiScale(){
    try{
        var s = +Packages.arc.scene.ui.layout.Scl.scl(1);
        return s > 0.25 ? s : 1;
    }catch(e){
        return 1;
    }
}

function newDialog(title){
    var style = null;
    try{ style = Styles.fullDialog; }catch(e){ style = null; }
    var d = style != null ? new Packages.mindustry.ui.dialogs.BaseDialog(title, style) : new Packages.mindustry.ui.dialogs.BaseDialog(title);
    d.cont.margin(8, 8, 8, 8);
    d.addCloseButton();
    return d;
}

function newLabel(text){
    return new Packages.arc.scene.ui.Label(text);
}

// ------------------------------------------------------------------ text with links

function isWide(ch){
    var c = ch.charCodeAt(0);
    return (c >= 0x2E80 && c <= 0x9FFF) || (c >= 0xF900 && c <= 0xFAFF) || (c >= 0xFF00 && c <= 0xFFEF);
}

// a curly quote that opens a quotation inside a Chinese text counts as a wide character too (it must not end a line)
function wideAt(line, i){
    var ch = line.charAt(i);
    if(isWide(ch)) return true;
    return (ch == "\u201c" || ch == "\u2018") && i + 1 < line.length && isWide(line.charAt(i + 1));
}

function colorOf(tag){
    if(tag == null || tag.length == 0) return null;
    try{
        if(tag.charAt(0) == "#") return Color.valueOf(tag.substring(1));
        if(tag == "accent") return Pal.accent;
        return Packages.arc.graphics.Colors.get(tag);
    }catch(e){
        return null;
    }
}

// A line of the bundle text -> pieces: {text, color, link, space}. space tells that a blank was before the piece.
function tokenize(line){
    var out = [];
    var color = null, link = null;
    var buf = "", bufSpace = false, space = false, pend = "", pendSpace = false;
    function flush(){
        if(buf.length > 0) out.push({text: buf, color: color, link: link, space: bufSpace});
        buf = "";
        bufSpace = false;
    }
    var i = 0, n = line.length;
    while(i < n){
        var ch = line.charAt(i);
        if(ch == "["){
            var j = line.indexOf("]", i);
            if(j > i){
                flush();
                var tag = line.substring(i + 1, j);
                color = tag.length > 0 ? tag : null;
                i = j + 1;
                continue;
            }
        }
        if(ch == "~"){
            if(link == null){
                var k = line.indexOf("|", i);
                if(k > i){
                    flush();
                    link = line.substring(i + 1, k);
                    i = k + 1;
                    continue;
                }
            }else{
                flush();
                link = null;
                i++;
                continue;
            }
        }
        if(ch == " "){
            flush();
            space = true;
            i++;
            continue;
        }
        if(wideAt(line, i)){
            flush();
            if(OPENING.indexOf(ch) >= 0){
                if(pend.length == 0) pendSpace = space;
                pend += ch;
                space = false;
                i++;
                continue;
            }
            var text = pend + ch;
            var sp = pend.length > 0 ? pendSpace : space;
            pend = "";
            space = false;
            i++;
            while(i < n && CLOSING.indexOf(line.charAt(i)) >= 0){
                text += line.charAt(i);
                i++;
            }
            out.push({text: text, color: color, link: link, space: sp});
            continue;
        }
        if(buf.length == 0){
            bufSpace = pend.length > 0 ? pendSpace : space;
            space = false;
            buf = pend;
            pend = "";
        }
        buf += ch;
        i++;
    }
    flush();
    if(pend.length > 0) out.push({text: pend, color: color, link: link, space: pendSpace});
    return out;
}

var NO_LINE_START = /^[:;!?»…]+$/;

var widths = {};

// width of a text in pixels, as a label draws it
function widthPx(s){
    var w = widths[s];
    if(w === undefined){
        w = +newLabel(s).getPrefWidth();
        widths[s] = w;
    }
    return w;
}

function spacePx(){
    var w = widthPx("a a") - widthPx("aa");
    return w > 0 ? w : 4;
}

// pieces -> lines no wider than limit (pixels). A line is a list of segments {text, color, link, gap, w}: neighbours of one style
// are one label, and the width of a segment is measured as that label draws it (the width of a text is not the sum of the
// widths of its words: every glyph has a space after it, except the last one).
function layoutLines(tokens, limit){
    var sp = spacePx();
    var lines = [], segs = [], prev = null;
    function widthOf(list){
        var w = 0;
        list.forEach(g => { w += g.gap + g.w; });
        return w;
    }
    for(var i = 0; i < tokens.length; i++){
        var t = tokens[i];
        var last = segs.length > 0 ? segs[segs.length - 1] : null;
        var cand, rest;
        if(last != null && last.color === t.color && last.link === t.link){
            var txt = last.text + (t.space ? " " : "") + t.text;
            cand = {text: txt, color: t.color, link: t.link, gap: last.gap, w: widthPx(txt)};
            rest = segs.slice(0, segs.length - 1);
        }else{
            cand = {text: t.text, color: t.color, link: t.link, gap: (last != null && t.space) ? sp : 0, w: widthPx(t.text)};
            rest = segs.slice();
        }
        var canBreak = last != null && (t.space || (prev != null && (isWide(prev.text.charAt(prev.text.length - 1)) || isWide(t.text.charAt(0)))));
        // a sign that stands alone after a blank (French " :" and " ;") never starts a line
        if(canBreak && NO_LINE_START.test(t.text)) canBreak = false;
        if(canBreak && widthOf(rest) + cand.gap + cand.w > limit - 1){
            lines.push(segs);
            segs = [{text: t.text, color: t.color, link: t.link, gap: 0, w: widthPx(t.text)}];
        }else{
            rest.push(cand);
            segs = rest;
        }
        prev = t;
    }
    if(segs.length > 0) lines.push(segs);
    return lines;
}

function addSegment(row, seg, scl, st){
    var lab = newLabel(seg.text);
    var cell;
    if(seg.link != null){
        var link = seg.link;
        var lc = Color.valueOf(LINK_COLOR);
        lab.setColor(lc);
        lab.touchable = Touchable.enabled;
        lab.clicked(run(safe("guide link " + link, () => { goTo(st, link); })));
        var holder = new Table();
        holder.left().top();
        holder.add(lab).left().top().row();
        holder.image().color(lc).height(1).growX().row();
        cell = row.add(holder).left().top();
    }else{
        var c = colorOf(seg.color);
        if(c != null) lab.setColor(c);
        cell = row.add(lab).left().top();
    }
    if(seg.gap > 0) cell.padLeft(seg.gap / scl);
}

// one paragraph, broken into lines of the width W (interface units)
function flowInto(tbl, line, W, st){
    var scl = uiScale();
    layoutLines(tokenize(line), W * scl).forEach(ln => {
        var row = new Table();
        row.left().top();
        ln.forEach(seg => { addSegment(row, seg, scl, st); });
        tbl.add(row).left().top().row();
    });
}

// the lines of a text: paragraphs and list items
function addText(parent, text, W, st){
    ("" + text).split("\n").forEach(ln => {
        if(ln.length == 0) return;
        var bullet = ln.indexOf("- ") === 0;
        if(bullet) ln = ln.substring(2);
        var item = new Table();
        item.left().top();
        var inner = W;
        if(bullet){
            var bw = Math.ceil(widthPx("•") / uiScale()) + 8;
            item.add("•").left().top().width(bw);
            inner = W - bw;
        }
        var para = new Table();
        para.left().top();
        flowInto(para, ln, inner, st);
        item.add(para).left().top();
        parent.add(item).left().padBottom(7).row();
    });
}

// "key|what it does" lines: the keys in a column
function addKeys(parent, spec, W, st){
    var rows = [];
    ("" + spec).split("\n").forEach(l => {
        var i = l.indexOf("|");
        if(i > 0) rows.push({key: l.substring(0, i), act: l.substring(i + 1)});
    });
    var scl = uiScale();
    var keyW = 0;
    rows.forEach(r => { keyW = Math.max(keyW, widthPx(r.key)); });
    keyW = Math.ceil(keyW / scl) + 14;
    var grid = new Table();
    grid.left().top();
    rows.forEach(r => {
        var kl = newLabel(r.key);
        kl.setColor(Pal.accent);
        grid.add(kl).left().top().width(keyW).padBottom(5);
        var at = new Table();
        at.left().top();
        flowInto(at, r.act, W - keyW, st);
        grid.add(at).left().top().padBottom(5).row();
    });
    parent.add(grid).left().padBottom(8).row();
}

function addHeading(parent, text, color, W){
    var head = parent.add(text);
    head.color(color).left().padBottom(2);
    try{ head.get().setFontScale(1.15); }catch(e){  }
    parent.row();
    parent.image().color(color).height(3).width(W).padBottom(10).row();
}

// ------------------------------------------------------------------ the page

function mark(open){
    var ic = open ? Packages.mindustry.gen.Iconc.downOpen : Packages.mindustry.gen.Iconc.rightOpen;
    // Rhino gives a Java char as a number
    if(typeof ic === "number") ic = String.fromCharCode(ic);
    return "[accent]" + ic + "[]";
}

function showMark(tab){
    tab.head.setText(mark(tab.open) + "  " + tab.title);
}

function setOpen(tab, open){
    tab.open = open;
    tab.col.setCollapsed(!open, false);
    showMark(tab);
}

function scrollToTab(st, tab){
    try{
        var v = tab.head.localToAscendantCoordinates(st.list, Tmp.v1.set(0, 0));
        var top = v.y + tab.head.getHeight();
        st.pane.setScrollYForce(Math.max(0, st.list.getHeight() - top - 8 * uiScale()));
    }catch(e){
        logErr("guide scroll", e);
    }
}

function openTab(st, tab){
    st.tabs.forEach(o => { if(o !== tab && o.open) setOpen(o, false); });
    setOpen(tab, true);
    st.openId = tab.id;
    // the layout settles in a frame or two; then the tab is brought to the top
    Time.run(4, () => { scrollToTab(st, tab); });
}

function closeTab(st, tab){
    setOpen(tab, false);
    st.openId = null;
}

function goTo(st, id){
    if(id == "ship"){
        st.pane.setScrollYForce(0);
        return;
    }
    var tab = st.byId[id];
    if(tab == null) return;
    if(tab.open) scrollToTab(st, tab); else openTab(st, tab);
}

function buildSummary(list, st){
    var W = st.W;
    addHeading(list, bundle("ycb.guide.ship.title"), Color.valueOf(SUMMARY_COLOR), W);
    addText(list, bundle("ycb.guide.ship.text"), W, st);
    list.add(bundle("ycb.guide.ship.keys.title")).color(Color.lightGray).left().padBottom(4).row();
    addKeys(list, bundle("ycb.guide.ship.keys"), W, st);
    addText(list, bundle("ycb.guide.ship.phone"), W, st);
}

function buildTab(list, st, tb){
    var W = st.W;
    var tab = {id: tb.id, title: bundle("ycb.guide." + tb.id + ".title"), open: false, head: null, col: null};
    var head = list.button("", run(safe("guide tab " + tb.id, () => { if(tab.open) closeTab(st, tab); else openTab(st, tab); })));
    head.height(54).width(W).padTop(6).padBottom(2).color(Color.valueOf(tb.color));
    tab.head = head.get();
    try{
        tab.head.getLabel().setAlignment(Align.left);
        tab.head.getLabelCell().padLeft(16);
    }catch(e){  }
    list.row();
    tab.col = new Packages.arc.scene.ui.layout.Collapser(cons(t => {
        t.top().left();
        t.margin(10, 12, 4, 4);
        addText(t, bundle("ycb.guide." + tb.id + ".text"), W - 16, st);
    }), true);
    list.add(tab.col).width(W).left().row();
    showMark(tab);
    st.tabs.push(tab);
    st.byId[tb.id] = tab;
}

function fill(d, st){
    widths = {};
    st.W = pageWidth();
    st.tabs = [];
    st.byId = {};
    st.openId = null;
    d.cont.clear();
    d.cont.add(bundle("ycb.guide.hint")).width(st.W).wrap().center().color(Color.lightGray).padBottom(8).row();
    var cell = d.cont.pane(Styles.noBarPane, cons(list => {
        st.list = list;
        list.top();
        buildSummary(list, st);
        list.image().color(Color.gray).height(2).width(st.W).padTop(6).padBottom(4).row();
        TABS.forEach(tb => { buildTab(list, st, tb); });
    }));
    cell.grow().row();
    st.pane = cell.get();
}

var guideState = null;

function buildGuide(){
    var st = {W: 0, tabs: [], byId: {}, list: null, pane: null, openId: null};
    var d = newDialog(bundle("ycb.guide.title"));
    fill(d, st);
    // a turn of the screen changes the width: the page is laid out again, with the same tab open
    d.update(run(safe("guide resize", () => {
        if(d.getScene() == null || pageWidth() === st.W) return;
        var keep = st.openId, y = st.pane.getScrollY();
        fill(d, st);
        if(keep != null){
            var tab = st.byId[keep];
            if(tab != null){
                setOpen(tab, true);
                st.openId = keep;
            }
        }
        Time.run(4, () => { try{ st.pane.setScrollYForce(y); }catch(e){  } });
    })));
    guideState = st;
    return d;
}

// openGuide() opens the guide; openGuide("magnets") opens it with that tab unfolded.
function openGuide(id){
    if(Vars.headless) return;
    try{
        var d = buildGuide();
        d.show();
        if(typeof id === "string" && id.length > 0){
            var st = guideState;
            Time.run(6, () => { goTo(st, id); });
        }
    }catch(e){
        logErr("open guide", e);
    }
}

F.guideGoTo = id => { if(guideState != null) goTo(guideState, id); };

// A phone draws the sprites of a mod with the nearest-pixel filter (its linear filtering setting is off there by default),
// and the 64-pixel icon, shown at about 30 units, comes out with strokes of uneven width that change with the screen density
// and with the half pixels of the layout after a turn. So the icon lives in a texture of its own with a smooth filter.
var smoothRegion = null;

function smoothIcon(){
    if(smoothRegion !== null) return smoothRegion === false ? null : smoothRegion;
    smoothRegion = false;
    try{
        var mod = Vars.mods.locateMod(MOD);
        var fi = mod == null ? null : mod.root.child("sprites").child("guide-button.png");
        if(fi != null && fi.exists()){
            var TF = Packages.arc.graphics.Texture.TextureFilter;
            var tex = new Packages.arc.graphics.Texture(fi, true);
            tex.setFilter(TF.mipMapLinearLinear, TF.linear);
            smoothRegion = new Packages.arc.graphics.g2d.TextureRegion(tex);
        }
    }catch(e){
        logErr("guide icon texture", e);
        smoothRegion = false;
    }
    return smoothRegion === false ? null : smoothRegion;
}

function guideIcon(){
    var region = smoothIcon();
    if(region == null) region = Core.atlas.find(BUTTON_SPRITE);
    if(region == null || !region.found()) return Icon.book;
    var dr = new Packages.arc.scene.style.TextureRegionDrawable(region);
    try{
        dr.setMinWidth(BUTTON_ICON_SIZE);
        dr.setMinHeight(BUTTON_ICON_SIZE);
    }catch(e){  }
    return dr;
}

function addGuideButton(table, size, style){
    size = size || 48;
    var icon = Math.min(BUTTON_ICON_SIZE, size - 8);
    var cell = table.button(guideIcon(), style || Styles.clearNonei, run(safe("guide button", () => { openGuide(); })));
    cell.size(size);
    try{ cell.get().name = BUTTON_NAME; }catch(e){ logErr("guide button name", e); }
    try{ cell.get().resizeImage(icon); }catch(e){
        try{ cell.get().getImageCell().size(icon); }catch(e2){  }
    }
    try{ cell.tooltip("@ycb.guide.title"); }catch(e){  }
    return cell;
}

var frame = null;
var frameOk = false;

var menuRow = null;
var menuLooked = -1000;
var frameTick = 0;

function menuWindow(){
    if(Core.scene == null) return null;
    if(menuRow == null || menuRow.getScene() == null){
        menuRow = null;
        if(frameTick - menuLooked < 30) return null;
        menuLooked = frameTick;
        menuRow = Core.scene.find("inputTable");
        if(menuRow == null) return null;
    }
    var row = menuRow;
    var win = row.parent != null ? row.parent : row;
    for(var e = win; e != null; e = e.parent){
        if(e.visible === false) return null;
    }
    return win;
}

var frameSized = false;

function placeFrame(){
    frameTick++;
    frameOk = false;
    if(!Vars.state.isGame() || !Vars.ui.hudfrag.shown) return;
    var win = menuWindow();
    if(win == null) return;
    var v = win.localToStageCoordinates(Tmp.v1.set(0, 0));
    if(!frameSized){ frame.pack(); frameSized = true; }
    // keep the frame on the screen: after a turn of the screen the menu can be so wide that its left edge is at the border
    var fx = v.x - BUTTON_FRAME_GAP - frame.getWidth(), fy = v.y;
    fx = Math.max(0, Math.min(fx, Core.scene.getWidth() - frame.getWidth()));
    fy = Math.max(0, Math.min(fy, Core.scene.getHeight() - frame.getHeight()));
    frame.setPosition(fx, fy);
    frameOk = true;
}

function buildFrame(){
    frame = new Table();
    frame.name = "ycb-guide-frame";
    frame.background(Tex.pane);
    frame.margin(4);
    frame.touchable = Touchable.enabled;
    addGuideButton(frame);
    frame.pack();
    frame.visibility = boolp(() => frameOk);
    Vars.ui.hudGroup.addChild(frame);
    var ticker = new Packages.arc.scene.Element();
    ticker.touchable = Touchable.disabled;
    ticker.update(run(safe("guide frame", () => { placeFrame(); })));
    Vars.ui.hudGroup.addChild(ticker);
}

// A floating frame next to the build menu is for the PC only: on a phone the menu changes its size with the turn of the
// screen and the frame landed on top of the interface. There the button sits in the button panel (hud.js).
onEvent(ClientLoadEvent, () => { if(!Vars.mobile) buildFrame(); });

F.openGuide = openGuide;
F.addGuideButton = addGuideButton;
