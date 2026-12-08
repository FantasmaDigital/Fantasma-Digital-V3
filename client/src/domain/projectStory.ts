/** Divide el relato de un proyecto en capítulos con título. */
export interface Chapter {
  title: string;
  text: string;
}

/** Un párrafo como "DESAFÍO: ..." se titula con su prefijo; los demás se numeran. */
export function storyChapters(story: readonly string[]): Chapter[] {
  return story.map((paragraph, index) => {
    const match = /^(\p{Lu}+):\s*(.+)$/su.exec(paragraph);
    if (!match) return { title: `Capítulo ${index + 1}`, text: paragraph };
    const label = match[1]!;
    return { title: label[0] + label.slice(1).toLowerCase(), text: match[2]! };
  });
}
