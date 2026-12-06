/**
 * Live reporter for the step-shaped specs.
 *
 * Prints one line per `test.step()`: the running step first ("… 3 creates a
 * role"), then repaints that same line with its result — green ✓, red ✘, blue
 * - for a skipped step — and the run totals at the end. Detail lines own the
 * console, so this replaces `list` (pairing both swallows the step lines).
 * Which means it must also print failures.
 *
 * Stdout is not a terminal when the output is captured or piped; there the
 * running line is skipped and each step is printed once, finished, so logs stay
 * greppable. `FORCE_COLOR=0` turns the colors off too.
 */
import { relative } from 'node:path'
import type { Reporter, TestCase, TestResult, TestStep } from '@playwright/test/reporter'

const tty = (Boolean(process.stdout.isTTY) || process.env.FORCE_COLOR === '1') && process.env.FORCE_COLOR !== '0'
const CLEAR = '\r\x1b[2K'
const RESET = '\x1b[0m'
const GREEN = '\x1b[32m'
const RED = '\x1b[31m'
const BLUE = '\x1b[34m'
const YELLOW = '\x1b[33m'
const DIM = '\x1b[2m'

const color = (code: string, text: string) => (tty ? `${code}${text}${RESET}` : text)

const time = (duration: number) => (duration < 1000 ? `${duration}ms` : `${(duration / 1000).toFixed(1)}s`)

/** `(2.7s)` in yellow, `(skipped)` dim */
const elapsed = (duration: number) => (duration < 0 ? color(DIM, '(skipped)') : color(YELLOW, `(${time(duration)})`))

/** `tests\e2e\role.spec.ts:78:5` */
function where(test: TestCase, step: TestStep) {
  const location = step.location ?? test.location
  const file = location ? relative(process.cwd(), location.file) : test.location.file
  return location ? `${file}:${location.line}:${location.column}` : file
}

/**
 * The running line must fit one terminal row: a wrapped line can only be erased
 * on its last row, which leaves the wrapped-up text behind. So it is cut to the
 * reported width (conservative 80 when the width is unknown) and never wraps.
 */
function fit(text: string) {
  const width = process.stdout.columns || 80
  return text.length < width ? text : text.slice(0, width - 1)
}

/** `[chromium] › tests\e2e\role.spec.ts:78:5 › adds a permission to the role` */
function label(test: TestCase, step: TestStep) {
  const project = test.parent.project()?.name
  return `${project ? `[${project}] › ` : ''}${where(test, step)} › ${step.title}`
}

export default class StepReporter implements Reporter {
  private step = 0
  private stepsInTest = 0
  private passed = 0
  private failed = 0
  private skipped = 0
  /** A running line is on screen without its newline yet. */
  private pending = false

  onTestBegin(_test: TestCase) {
    this.step = 0
    this.stepsInTest = 0
  }

  onStepBegin(test: TestCase, _result: TestResult, step: TestStep) {
    if (step.category !== 'test.step') return
    this.step++
    this.stepsInTest++
    if (tty) {
      this.pending = true
      // Fitted before the color codes are added: they count toward length but not width.
      const text = fit(`  …  ${String(this.step).padStart(2)} ${label(test, step)}`)
      process.stdout.write(`${DIM}${text}${RESET}`)
    }
  }

  onStepEnd(test: TestCase, _result: TestResult, step: TestStep) {
    if (step.category !== 'test.step') return
    const skipped = step.duration < 0 || step.annotations.some(a => a.type === 'skip')
    const mark = step.error ? color(RED, '✘') : skipped ? color(BLUE, '-') : color(GREEN, '✓')
    const line = `${mark} ${String(this.step).padStart(3)} ${label(test, step)} ${elapsed(step.duration)}`
    process.stdout.write(`${this.pending ? CLEAR : ''}  ${line}\n`)
    this.pending = false
  }

  onTestEnd(test: TestCase, result: TestResult) {
    // A step that timed out mid-run leaves its unfinished line behind.
    if (this.pending) {
      process.stdout.write(CLEAR)
      this.pending = false
    }
    if (result.status === 'skipped') this.skipped++
    else if (result.status === 'passed') this.passed++
    else this.failed++

    // Step-shaped specs already printed each task; only step-less ones need a line.
    if (this.stepsInTest === 0) {
      const mark = result.status === 'passed' ? color(GREEN, '✓') : result.status === 'skipped' ? color(BLUE, '-') : color(RED, '✘')
      process.stdout.write(
        `  ${mark} ${String(this.step).padStart(3)} [${test.parent.project()?.name}] › ${relative(process.cwd(), test.location.file)}:${test.location.line} › ${test.title} ${elapsed(result.duration)}\n`
      )
    }

    if (result.error) {
      process.stdout.write(`  ${color(RED, result.error.message)}\n`)
      if (result.error.location) {
        const { file, line, column } = result.error.location
        process.stdout.write(`  at ${relative(process.cwd(), file)}:${line}:${column}\n`)
      }
    }
  }

  onEnd(result: { duration: number }) {
    const skipped = this.skipped ? `, ${this.skipped} skipped` : ''
    const failure = this.failed ? color(RED, `${this.failed} failed`) : `${this.failed} failed`
    process.stdout.write(`\n${this.passed} passed, ${failure}${skipped} (${time(result.duration)})\n`)
  }
}
