// A question with answers besides not going on, the last of them the call to
// action. Dismissing it is not going on.
import { Modal, Setting, type App } from 'obsidian';

class Choose extends Modal {
	private answered = false;

	constructor(
		app: App,
		private readonly title: string,
		private readonly body: (el: HTMLElement) => void,
		private readonly answers: string[],
		private readonly done: (answer: number | null) => void,
	) {
		super(app);
	}

	onOpen(): void {
		this.setTitle(this.title);
		this.body(this.contentEl);
		const buttons = new Setting(this.contentEl).addButton((button) => button.setButtonText('Cancel').onClick(() => this.close()));
		this.answers.forEach((answer, which) => {
			buttons.addButton((button) => {
				button.setButtonText(answer).onClick(() => {
					this.answered = true;
					this.done(which);
					this.close();
				});
				if (which === this.answers.length - 1) button.setCta();
			});
		});
	}

	onClose(): void {
		if (!this.answered) this.done(null);
	}
}

/** Which of `answers` was chosen, by its place, or null when the question was dismissed. */
export function choose(app: App, title: string, body: (el: HTMLElement) => void, answers: string[]): Promise<number | null> {
	return new Promise((resolve) => new Choose(app, title, body, answers, resolve).open());
}

/** A question with two answers, the call to action or not going on. Dismissing it is the cautious one. */
export async function confirm(app: App, title: string, body: (el: HTMLElement) => void, cta: string): Promise<boolean> {
	return (await choose(app, title, body, [cta])) !== null;
}
