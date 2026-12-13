import { DialogueLine, Lang } from '../types';
import { t } from '../i18n';
import { SEPIA, drawEngravedBox } from '../render/palette';
import { drawDialoguePortrait } from '../render/portraits';
import { synth } from '../audio/synth';

export class DialogueSystem {
  private queue: DialogueLine[] = [];
  private index = 0;
  private charPos = 0;
  private charTimer = 0;
  private choiceIndex = 0;
  private choiceRects: Array<{ x: number; y: number; w: number; h: number }> = [];
  private onComplete: (() => void) | null = null;

  public isActive(): boolean {
    return this.queue.length > 0;
  }

  public start(lines: DialogueLine[], onComplete?: () => void): void {
    this.queue = lines;
    this.index = 0;
    this.charPos = 0;
    this.charTimer = 0;
    this.choiceIndex = 0;
    this.onComplete = onComplete ?? null;
  }

  public update(dt: number, lang: Lang): void {
    if (!this.isActive()) return;
    const current = this.queue[this.index];
    const full = t(current.text, lang);
    if (this.charPos < full.length) {
      this.charTimer += dt;
      const speed = 0.019;
      while (this.charTimer >= speed && this.charPos < full.length) {
        this.charTimer -= speed;
        this.charPos++;
        if (this.charPos % 4 === 0 && full[this.charPos - 1] !== ' ') {
          synth.playUiBlip(260 + (this.charPos % 5) * 28);
        }
      }
    }
  }

  public handleKey(code: string, lang: Lang): void {
    if (!this.isActive()) return;
    const current = this.queue[this.index];
    const full = t(current.text, lang);
    const hasChoices = Boolean(current.choices && current.choices.length > 0);
    const textDone = this.charPos >= full.length;

    if (hasChoices && textDone) {
      const len = current.choices!.length;
      if (code === 'ArrowUp' || code === 'KeyW') {
        this.choiceIndex = (this.choiceIndex + len - 1) % len;
        synth.playUiBlip(340);
        return;
      }
      if (code === 'ArrowDown' || code === 'KeyS') {
        this.choiceIndex = (this.choiceIndex + 1) % len;
        synth.playUiBlip(340);
        return;
      }
    }

    if (code === 'Space' || code === 'Enter' || code === 'KeyE') {
      this.advance(lang);
    }
  }

  public handlePointer(x: number, y: number, _w: number, _h: number, lang: Lang): void {
    if (!this.isActive()) return;
    const line = this.queue[this.index];
    const full = t(line.text, lang);
    const textDone = this.charPos >= full.length;

    if (line.choices && line.choices.length > 0 && textDone) {
      for (let idx = 0; idx < this.choiceRects.length; idx++) {
        const r = this.choiceRects[idx];
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          this.choiceIndex = idx;
          this.advance(lang);
          return;
        }
      }
      return;
    }

    this.advance(lang);
  }

  public advance(lang: Lang): void {
    if (!this.isActive()) return;
    const current = this.queue[this.index];
    const full = t(current.text, lang);
    if (this.charPos < full.length) {
      this.charPos = full.length;
      return;
    }

    if (current.choices && current.choices.length > 0) {
      const chosen = current.choices[this.choiceIndex];
      synth.playUiBlip(460);
      this.queue = [];
      this.onComplete = null;
      this.choiceIndex = 0;
      chosen.onSelect();
      return;
    }

    this.index++;
    this.charPos = 0;
    this.charTimer = 0;
    this.choiceIndex = 0;
    if (this.index >= this.queue.length) {
      const cb = this.onComplete;
      this.queue = [];
      this.onComplete = null;
      if (cb) cb();
    } else {
      synth.playUiBlip(380);
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number, lang: Lang, time: number): void {
    if (!this.isActive()) return;
    const line = this.queue[this.index];
    const full = t(line.text, lang);
    const visible = full.slice(0, this.charPos);
    const textDone = this.charPos >= full.length;

    const hasChoices = Boolean(line.choices && line.choices.length > 0 && textDone);
    const boxW = w - 64;
    const boxX = 32;
    const textX = line.portrait ? boxX + 128 : boxX + 24;
    const maxW = boxX + boxW - textX - 24;

    // Pre-wrap full text to dynamically size the box so text NEVER clips!
    ctx.save();
    let fontSize = 17;
    let lineH = 23;
    let wrappedFull = wrapLines(ctx, full, maxW, `${fontSize}px Georgia, serif`);
    if (wrappedFull.length > 4) {
      fontSize = 15;
      lineH = 20;
      wrappedFull = wrapLines(ctx, full, maxW, `${fontSize}px Georgia, serif`);
    }
    const visibleLines = wrapLines(ctx, visible, maxW, `${fontSize}px Georgia, serif`);

    const headerOffset = line.speaker ? 52 : 30;
    const neededH = Math.max(134, headerOffset + wrappedFull.length * lineH + 30);
    const boxH = Math.min(205, neededH);
    const boxY = h - boxH - 16;

    drawEngravedBox(ctx, boxX, boxY, boxW, boxH, 'rgba(24, 17, 12, 0.95)', '#c9b48c');

    if (line.portrait) {
      const pSize = Math.min(96, boxH - 34);
      drawDialoguePortrait(ctx, line.portrait, boxX + 16, boxY + (boxH - pSize) / 2, pSize, time);
    }

    let textY = boxY + 34;
    if (line.speaker) {
      ctx.fillStyle = SEPIA.gold;
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillText(t(line.speaker, lang), textX, boxY + 28);
      textY = boxY + 52;
    }

    ctx.fillStyle = '#f2e8d2';
    ctx.font = `${fontSize}px Georgia, serif`;
    visibleLines.forEach((ln, i) => {
      ctx.fillText(ln, textX, textY + i * lineH);
    });

    if (hasChoices && line.choices) {
      // Auto-size choice box width to fit the longest choice comfortably
      ctx.font = 'bold 15px Georgia, serif';
      let longestChoice = 360;
      for (const ch of line.choices) {
        const cw = ctx.measureText(`▶ ${t(ch.label, lang)}`).width + 44;
        if (cw > longestChoice) longestChoice = cw;
      }
      const cW = Math.min(boxW - 12, longestChoice);
      const cH = line.choices.length * 34 + 20;
      const cX = boxX + boxW - cW;
      const cY = Math.max(66, boxY - cH - 10);

      drawEngravedBox(ctx, cX, cY, cW, cH, 'rgba(24, 17, 12, 0.97)', SEPIA.gold);

      this.choiceRects = [];
      line.choices.forEach((ch, idx) => {
        const selected = idx === this.choiceIndex;
        const cy = cY + 30 + idx * 34;
        this.choiceRects.push({ x: cX, y: cy - 22, w: cW, h: 32 });
        if (selected) {
          ctx.fillStyle = 'rgba(201, 155, 66, 0.22)';
          ctx.fillRect(cX + 8, cy - 20, cW - 16, 28);
        }
        ctx.fillStyle = selected ? '#fff5dc' : '#c4b293';
        const label = `${selected ? '▶ ' : '   '}${t(ch.label, lang)}`;
        const chFont = ctx.measureText(label).width > cW - 28 ? '13.5px Georgia, serif' : selected ? 'bold 15px Georgia, serif' : '14.5px Georgia, serif';
        ctx.font = chFont;
        ctx.fillText(label, cX + 16, cy, cW - 32);
      });
    } else if (textDone) {
      ctx.fillStyle = SEPIA.gold;
      ctx.font = '12.5px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText(lang === 'ru' ? '▼ КЛИК / ТАП / ПРОБЕЛ' : '▼ CLICK / TAP / SPACE', boxX + boxW - 18, boxY + boxH - 12);
    }

    ctx.restore();
  }
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, font: string): string[] {
  ctx.font = font;
  const words = text.split(' ');
  const lines: string[] = [];
  let curr = '';
  for (const word of words) {
    const test = curr ? `${curr} ${word}` : word;
    if (ctx.measureText(test).width > maxW && curr) {
      lines.push(curr);
      curr = word;
    } else {
      curr = test;
    }
  }
  if (curr) lines.push(curr);
  return lines;
}
