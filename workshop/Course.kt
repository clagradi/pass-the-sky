/*
 * Offline course workshop. Compiled using the Kotlin distribution bundled
 * with IntelliJ IDEA. Exports the actual playable layout and two example
 * control tapes for the help screen. All times are 120 Hz integer ticks.
 */
import java.io.File
import java.util.Random
import kotlin.math.*

private val gates = intArrayOf(49, 35, 53, 67, 42, 30, 55, 72, 48, 29, 47, 63)
private const val hz = 120
private const val first = 240
private const val spacing = 228
private const val radius = 0.095
private const val edge = 0.16
private const val round = 24 * hz

private data class Trace(val input: List<Int>, val deltas: List<Double>) {
    fun direct() = deltas.count { abs(it) <= radius }
    fun savedBy(other: Trace, extra: Double): List<Int> = deltas.indices.filter { i ->
        val d = deltas[i]
        val before = other.deltas[i]
        abs(before) > radius && d.sign == before.sign && abs(d) > radius && abs(d) <= radius + extra
    }
}

// A noisy controller looks a few frames ahead and updates only every
// 120–310 ms. All seeded runs are reproducible, including mistakes.
// These synthetic traces test mechanics. They aren't visitor research.
private fun pilot(id: Int): Trace {
    val r = Random(1977L + id * 983L)
    val horizon = .10 + r.nextDouble() * .28
    val error = .025 + r.nextDouble() * .126
    val trim = (r.nextDouble() - .5) * .17
    val perturbation = gates.map { trim + error * r.nextGaussian() }
    var y = .5
    var v = 0.0
    var until = 0
    var held = false
    val deltas = mutableListOf<Double>()
    val inputs = mutableListOf<Int>()
    repeat(round) { tick ->
        val i = min(gates.lastIndex, deltas.size)
        if (tick >= until) {
            val aim = gates[i] / 100.0 + perturbation[i]
            val toggle = y + v * horizon > aim
            if (held != toggle) {
                held = toggle
                inputs.add(tick)
            }
            until = tick + 15 + r.nextInt(23)
        }
        v = ((v + (if (held) -1.35 else 1.35) / hz) * .987).coerceIn(-.51, .51)
        y += v / hz
        if (y < edge || y > 1-edge) {
            y = y.coerceIn(edge, 1-edge)
            v = 0.0
        }
        if (tick + 1 == first + spacing * i) deltas.add(y - gates[i] / 100.0)
    }
    check(deltas.size == gates.size)
    return Trace(inputs, deltas)
}

// The paper sign can pass the very first wing at an empty stand.
// Restrict the search to actual unassisted flights, with no free points
// for parking at either wall. The two constant inputs reach the walls
// before ring 1. The JS replay also checks this with real input tapes.
private fun Trace.wings() = deltas.map { if (abs(it) > radius) it.sign.toInt() else 0 }
private data class Reach(val early: Int, val any: Int, val total: Int) {
    operator fun plus(b: Reach) = Reach(early + b.early, any + b.any, total + b.total)
    fun json() = """{"byRing6":$early,"byRing12":$any,"pairs":$total}"""
}

private fun paperPilot(path: String, pool: List<Trace>, example: Trace, extra: Double) {
    val parked = listOf(edge, 1-edge).map { wall ->
        Trace(emptyList(), gates.map { wall - it/100.0 })
    }
    fun eligible(a: Trace, maxSide: Int): Boolean {
        val wings = a.wings()
        return a.direct() == 6 && wings.first() != 0 &&
            wings.count { it == -1 } <= maxSide && wings.count { it == 1 } <= maxSide &&
            parked.none { it.savedBy(a, extra).isNotEmpty() }
    }
    // A wing is caught in the first half if any of rings 1–6 give a lift.
    fun reach(a: Trace, visitors: List<Trace>): Reach {
        var early = 0
        var any = 0
        for (b in visitors) {
            val first = b.savedBy(a, extra).firstOrNull() ?: continue
            if (first < gates.size / 2) early++
            any++
        }
        return Reach(early, any, visitors.size)
    }
    val train = pool.subList(1024, 2048)
    val ids = listOf(1024 to 3, 1024 to 4, 2048 to 4).asSequence()
        .map { (size, bound) -> (0 until size).filter { eligible(pool[it], bound) } }
        .first { it.isNotEmpty() }
    val (id, fit) = ids.map { it to reach(pool[it], train) }.sortedWith(
        compareByDescending<Pair<Int, Reach>> { it.second.early }
            .thenByDescending { it.second.any }.thenBy { it.first }
    ).first()
    val winner = pool[id]
    // Only the selected trace gets compared with the preview and the
    // pooled baseline on unseen recipient seeds. No selection on this set.
    val holdout = (4096..5119).map(::pilot)
    val reference = pool.take(1024).filter { it.direct() == 6 }
    val baseline = reference.fold(Reach(0,0,0)) { sum, a -> sum + reach(a, holdout) }
    val result = reach(winner, holdout)
    val original = reach(example, holdout)
    File(path).writeText("""
        {
          "source": "synthetic input from Course.kt",
          "pilot": $id,
          "toggles": ${winner.input},
          "wings": ${winner.wings()},
          "candidates": ${ids.size},
          "training": ${fit.json()},
          "holdout": {
            "recipientIds": [4096, 5119],
            "poster": ${result.json()},
            "originalPreview": ${original.json()},
            "pooledDonors": ${reference.size},
            "pooledSixMiss": ${baseline.json()}
          }
        }
    """.trimIndent()+"\n")
    println("paper pilot=$id of ${ids.size} eligible, early lifts ${result.early}/${result.total}")
}

fun main(args: Array<String>) {
    val trace = List(2048, ::pilot)
    val pairs = trace.chunked(2)
    val candidates = listOf(.055,.085,.115,.145,.175)
    // A wing is free points only for a precise near miss. Choose the
    // smallest width reaching at least 96% of the widest candidate's
    // coverage to avoid washing out the flight challenge.
    fun coverage(width: Double) = pairs.count { (a,b) -> b.savedBy(a,width).isNotEmpty() }
    val extra = candidates.first { coverage(it) >= .96 * coverage(candidates.last()) }
    for (width in candidates) {
        val saves = pairs.map { (a,b) -> b.savedBy(a,width).size }
        println("width=$width benefiting=${saves.count{it>0}}/${saves.size} assists=${saves.sum()}")
    }
    val (a,b) = pairs.first { (a,b) ->
        val saved = b.savedBy(a,extra)
        a.direct() in 5..9 && b.direct() in 5..9 && saved.size >= 2 && saved.first() == 0 &&
            abs(b.deltas.first()) > radius + .035 && abs(b.deltas.first()) < radius+extra-.015
    }
    println("example direct=${a.direct()},${b.direct()} assisted=${b.savedBy(a,extra)}")
    if (args.firstOrNull() == "--starter") {
        paperPilot(args.getOrNull(1) ?: "workshop/starter.json", trace, a, extra)
        return
    }
    val js = """
        // Generated by workshop/Course.kt. The preview tapes contain synthetic inputs.
        export const COURSE = ${gates.map{it/100.0}};
        export const HZ=$hz, ROUND=$round, FIRST=$first, SPACING=$spacing, EDGE=$edge;
        export const RADIUS=$radius, EXTRA=$extra;
        export const preview=[${a.input},${b.input}];
    """.trimIndent()+"\n"
    File(args.firstOrNull() ?: "src/course.js").writeText(js)
}
