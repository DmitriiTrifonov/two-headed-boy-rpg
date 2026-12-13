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

  public handlePointer(x: number, y: number, w: number, h: number, lang: Lang): void {
    if (!this.isActive()) return;
    const line = this.queue[this.index];
    const full = t(line.text, lang);
    const textDone = this.charPos >= full.length;

    if (line.choices && line.choices.length > 0 && textDone) {
      const boxW = w - 72;
      const boxH = 142;
      const boxX = 36;
      const boxY = h - boxH - 18;
      const cH = line.choices.length * 34 + 20;
      const cW = Math.min(540, boxW - 40);
      const cX = boxX + boxW - cW;
      const cY = boxY - cH - 10;

      for (let idx = 0; idx < line.choices.length; idx++) {
        const ry = cY + 10 + idx * 34;
        if (x >= cX && x <= cX + cW && y >= ry && y <= ry + 32) {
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
    const boxW = w - 72;
    const boxH = hasChoices ? 142 : 136;
    const boxX = 36;
    const boxY = h - boxH - 18;

    ctx.save();
    drawEngravedBox(ctx, boxX, boxY, boxW, boxH, 'rgba(24, 17, 12, 0.95)', '#c9b48c');

    let textX = boxX + 24;
    if (line.portrait) {
      drawDialoguePortrait(ctx, line.portrait, boxX + 18, boxY + 18, 96, time);
      textX = boxX + 132;
    }

    let textY = boxY + 34;
    if (line.speaker) {
      ctx.fillStyle = SEPIA.gold;
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillText(t(line.speaker, lang), textX, boxY + 30);
      textY = boxY + 56;
    }

    ctx.fillStyle = '#f2e8d2';
    ctx.font = '17px Georgia, serif';
    const maxW = boxX + boxW - textX - 24;
    const words = visible.split(' ');
    let curr = '';
    let y = textY;
    for (const word of words) {
      const test = curr ? `${curr} ${word}` : word;
      if (ctx.measureText(test).width > maxW) {
        ctx.fillText(curr, textX, y);
        curr = word;
        y += 23;
      } else {
        curr = test;
      }
    }
    if (curr) ctx.fillText(curr, textX, y);

    if (hasChoices && line.choices) {
      // Choice box floating just above the dialogue box
      const cH = line.choices.length * 34 + 20;
      const cW = Math.min(540, boxW - 40);
      const cX = boxX + boxW - cW;
      const cY = boxY - cH - 10;

      ctx.fillStyle = 'rgba(24, 17, 12, 0.96)';
      ctx.strokeStyle = SEPIA.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cX, cY, cW, cH, 4);
      ctx.fill();
      ctx.stroke();

      line.choices.forEach((ch, idx) => {
        const selected = idx === this.choiceIndex;
        const cy = cY + 30 + idx * 34;
        if (selected) {
          ctx.fillStyle = 'rgba(201, 155, 66, 0.2)';
          ctx.fillRect(cX + 8, cy - 20, cW - 16, 28);
        }
        ctx.fillStyle = selected ? '#fff5dc' : '#c4b293';
        ctx.font = selected ? 'bold 16px Georgia, serif' : '15px Georgia, serif';
        ctx.fillText(`${selected ? '▶ ' : '   '}${t(ch.label, lang)}`, cX + 18, cy);
      });
    } else if (textDone) {
      ctx.fillStyle = SEPIA.gold;
      ctx.font = '13px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText(lang === 'ru' ? '▼ КЛИК / ТАП / ПРОБЕЛ' : '▼ CLICK / TAP / SPACE', boxX + boxW - 20, boxY + boxH - 14);
    }

    ctx.restore();
  }
}
