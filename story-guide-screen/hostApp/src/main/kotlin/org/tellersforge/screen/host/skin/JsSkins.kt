package org.tellersforge.screen.host.skin

import com.caoccao.javet.interop.V8Host
import com.caoccao.javet.interop.V8Runtime
import com.caoccao.javet.interop.converters.JavetProxyConverter
import java.util.concurrent.Executors
import java.util.concurrent.Future
import java.util.concurrent.atomic.AtomicInteger
import org.jetbrains.skia.Image

/**
 * Runs the skins' own JavaScript painters (the files in skins/, the same ones the previews and
 * the browser page use) inside the host app, in the V8 engine, drawing through Skia. This keeps
 * one copy of every skin: when Danny refines a texture in skins/, the app follows.
 *
 * A few engines run side by side, each on its own thread with its own copy of the scripts, so a
 * screen's textures paint in parallel. Every call returns a finished picture or null.
 */
object JsSkins {
    /** Script files, in load order, as paths inside the app's resources (web/skins/...). */
    private val scripts: List<String> by lazy {
        val list = javaClass.getResourceAsStream("/web/skins/app/scripts.txt")?.bufferedReader()?.readLines().orEmpty()
        list.map { it.trim() }.filter { it.isNotEmpty() && !it.startsWith("#") }
    }

    private class Engine(val n: Int) {
        val thread = Executors.newSingleThreadExecutor { r -> Thread(r, "skin-painter-$n").apply { isDaemon = true; priority = Thread.NORM_PRIORITY - 1 } }
        var runtime: V8Runtime? = null
        var bridge: SkiaCanvasBridge? = null
        var broken = false

        fun ensure(): V8Runtime? {
            if (broken) return null
            runtime?.let { return it }
            return try {
                val rt = V8Host.getV8Instance().createV8Runtime<V8Runtime>()
                rt.converter = JavetProxyConverter()
                val b = SkiaCanvasBridge()
                rt.globalObject.set("__sk", b)
                rt.getExecutor("globalThis.window = globalThis; globalThis.global = globalThis;").executeVoid()
                for (s in listOf("/web/skins/app/canvas-shim.js") + scripts.map { "/web/skins/$it" } + "/web/skins/app/app-skins.js") {
                    val code = javaClass.getResourceAsStream(s)?.readBytes()?.decodeToString() ?: error("missing $s")
                    rt.getExecutor(code).setResourceName(s).executeVoid()
                }
                runtime = rt
                bridge = b
                rt
            } catch (t: Throwable) {
                System.err.println("Skin painters could not start: $t")
                broken = true
                null
            }
        }
    }

    private val count = (Runtime.getRuntime().availableProcessors() / 2).coerceIn(1, 4)
    private val engines = List(count) { Engine(it) }
    private val turn = AtomicInteger()

    /** False if the engine can't run on this computer (the app then shows the plain look). */
    @Volatile var available = true
        private set

    /** The skins the painters know, as the JavaScript catalogue lists them (id → JSON of its look). */
    fun catalogue(): String? = run(0) { rt, _ -> rt.getExecutor("JSON.stringify(TFApp.catalogue())").executeString() }

    /**
     * Paints one part of a skin: [role] is wall, header, page, hero, button or status (see app-skins.js).
     * [w] and [h] are in screen pixels, [scale] is the screen's pixels per dp.
     */
    fun paint(skin: String, role: String, w: Int, h: Int, seed: Int, scale: Double, extra: String = "{}"): Image? {
        val call = "TFApp.paint(${q(skin)}, ${q(role)}, $w, $h, $seed, $scale, $extra)"
        return run(turn.getAndIncrement()) { rt, b ->
            try {
                val id = rt.getExecutor("(() => { const c = $call; const id = c ? c._id() : -1; __tfCanvas.sweep(c ? [c] : []); return id; })()").executeInteger()
                if (id < 0) null else b.take(id)?.let { s -> s.makeImageSnapshot().also { s.close() } }
            } finally {
                rt.getExecutor("__tfCanvas.sweep([])").executeVoid()
            }
        }
    }

    /** A page's decor picture; Star Liner's also carries its blinking lamps (lit look and timings). */
    class Decor(val image: Image, val lit: Image?, val blinks: List<BlinkSpot>)
    class BlinkSpot(val sx: Int, val sy: Int, val x: Int, val y: Int, val w: Int, val h: Int, val period: Float, val duty: Float, val phase: Float)

    /** Lays out a page's decor on a clear picture the page's size (see TFApp.decor in app-skins.js). */
    fun decor(skin: String, w: Int, h: Int, seed: Int, scale: Double, free: String): Decor? {
        val call = "TFApp.decor(${q(skin)}, $w, $h, $seed, $scale, $free)"
        return run(turn.getAndIncrement()) { rt, b ->
            try {
                // "id litId sx sy x y w h period duty phase ..." as one line of numbers
                val line = rt.getExecutor("(() => { const c = $call; if (!c) { __tfCanvas.sweep([]); return ''; }" +
                    " const keep = c.lit ? [c, c.lit] : [c]; const out = [c._id(), c.lit ? c.lit._id() : -1];" +
                    " for (const k of (c.blinkList || [])) out.push(k.sx, k.sy, k.x, k.y, k.w, k.h, k.period, k.duty, k.phase);" +
                    " __tfCanvas.sweep(keep); return out.join(' '); })()").executeString()
                if (line.isNullOrBlank()) return@run null
                val n = line.trim().split(' ').map { it.toDouble() }
                val snap = { id: Int -> if (id < 0) null else b.take(id)?.let { s -> s.makeImageSnapshot().also { s.close() } } }
                val image = snap(n[0].toInt()) ?: return@run null
                val lit = snap(n[1].toInt())
                val spots = n.drop(2).chunked(9).filter { it.size == 9 }.map {
                    BlinkSpot(it[0].toInt(), it[1].toInt(), it[2].toInt(), it[3].toInt(), it[4].toInt(), it[5].toInt(), it[6].toFloat(), it[7].toFloat(), it[8].toFloat())
                }
                Decor(image, lit, spots)
            } finally {
                rt.getExecutor("__tfCanvas.sweep([])").executeVoid()
            }
        }
    }

    private fun q(s: String) = "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"") + "\""

    private fun <T> run(k: Int, job: (V8Runtime, SkiaCanvasBridge) -> T?): T? {
        if (!available) return null
        val e = engines[Math.floorMod(k, engines.size)]
        val f: Future<T?> = e.thread.submit<T?> {
            val rt = e.ensure() ?: return@submit null
            try {
                job(rt, e.bridge!!)
            } catch (t: Throwable) {
                System.err.println("Skin painter failed: $t")
                null
            }
        }
        val r = runCatching { f.get() }.getOrNull()
        if (engines.all { it.broken }) available = false
        return r
    }
}
