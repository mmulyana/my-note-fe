const MAX_BLOCKS = 20;
const READY_TIMEOUT = 600;
const DURATION = 420;
const BLOCK_DURATION = 260;
const BLOCK_STAGGER = 8;
const BOX_DURATION = 380;
const SAMPLES = 16;

const MODAL = "[data-note-modal]";
const PAGE = ".note-page";

interface Part {
  selector: string;
  suffix: string;
  type: string;
}

const TEXT_PARTS: Part[] = [{ selector: "", suffix: "", type: "note-block" }];
// note: blok yang punya kotak dipecah per bagian, karena lebarnya berubah sementara isinya tidak boleh ikut melar
const BOX_PARTS: [string, Part[]][] = [
  [".node-image", [{ selector: " .rich-image", suffix: "", type: "note-image" }]],
  [
    ".node-linkCard",
    [
      { selector: " .rich-link-card", suffix: "", type: "note-link" },
      { selector: " .rich-link-card-body", suffix: "-text", type: "note-link-text" },
      { selector: " .rich-link-card-thumb", suffix: "-thumb", type: "note-link-thumb" },
    ],
  ],
];

interface Edges {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Cover {
  frame: Edges;
  ratio: number;
  position: [number, number];
  radius: number[];
}

let listScroll = 0;

const blocksOf = (container: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`${container} .ProseMirror > *`));

const edgesOf = (el: Element): Edges => {
  const { left, top, right, bottom } = el.getBoundingClientRect();
  return { left, top, right, bottom };
};

// note: memakai timer, bukan requestAnimationFrame, karena browser menahan frame selama callback view transition berjalan
async function waitForBlocks(container: string) {
  const deadline = performance.now() + READY_TIMEOUT;
  while (blocksOf(container).length === 0 && performance.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 8));
  }
}

function visibleBlocks(blocks: HTMLElement[]) {
  const visible: { index: number; top: number; boxParts?: Part[] }[] = [];
  for (const [index, block] of blocks.entries()) {
    const { top, bottom, height } = block.getBoundingClientRect();
    if (top >= window.innerHeight) break;
    if (bottom > 0 && height > 0) {
      const boxParts = BOX_PARTS.find(([selector]) => block.matches(selector))?.[1];
      visible.push({ index, top, boxParts });
    }
    if (visible.length === MAX_BLOCKS) break;
  }
  return visible;
}

function readCover(container: string): Cover | null {
  const frame = document.querySelector<HTMLElement>(`${container} [data-note-cover]`);
  const img = frame?.querySelector("img");
  if (!frame || !img?.naturalWidth) return null;
  const edges = edgesOf(frame);
  if (edges.bottom <= 0 || edges.top >= window.innerHeight) return null;
  const corners = getComputedStyle(frame);
  const [x, y] = getComputedStyle(img)
    .objectPosition.split(" ")
    .map((part) => parseFloat(part) / 100);
  return {
    frame: edges,
    ratio: img.naturalWidth / img.naturalHeight,
    position: [x, y],
    radius: [
      corners.borderTopLeftRadius,
      corners.borderTopRightRadius,
      corners.borderBottomRightRadius,
      corners.borderBottomLeftRadius,
    ].map(parseFloat),
  };
}

// note: gambar yang belum termuat tingginya nol, jadi posisi blok di bawahnya ikut salah saat dipotret
async function imagesReady(container: string, lastBlock: number) {
  const images = [
    ...document.querySelectorAll<HTMLImageElement>(`${container} [data-note-cover] img`),
    ...blocksOf(container)
      .slice(0, lastBlock + 1)
      .flatMap((block) => Array.from(block.querySelectorAll<HTMLImageElement>("img.rich-image, .rich-link-card img"))),
  ];
  await Promise.race([
    Promise.all(images.map((img) => img.decode().catch(() => {}))),
    new Promise((resolve) => setTimeout(resolve, 200)),
  ]);
}

function layoutImage(frame: Edges, { ratio, position }: Cover) {
  const frameWidth = frame.right - frame.left;
  const frameHeight = frame.bottom - frame.top;
  const width = Math.max(frameWidth, frameHeight * ratio);
  const height = width / ratio;
  const left = (width - frameWidth) * position[0];
  const top = (height - frameHeight) * position[1];
  return {
    width,
    height,
    left,
    top,
    right: width - frameWidth - left,
    bottom: height - frameHeight - top,
  };
}

// note: modal dan halaman memotong gambar yang sama di skala berbeda, jadi snapshot yang sudah terpotong tidak akan pernah bertemu pas.
// Yang dipotret gambar utuhnya, lalu bingkai dan sudut membulatnya dianimasikan lewat clip-path
function coverCaptureCss(container: string, cover: Cover) {
  const { width, height, left, top } = layoutImage(cover.frame, cover);
  return `${container} [data-note-cover] { background: none; }
${container} [data-note-cover] img { view-transition-name: note-cover; position: absolute; max-width: none; left: ${-left}px; top: ${-top}px; width: ${width}px; height: ${height}px; }`;
}

const easeOut = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;

// note: sisi kiri atas dan kanan bawah berjalan di waktu berbeda supaya cover terlihat membentang dari kiri atas, bukan bergeser dari kanan bawah
function frames(from: Edges, to: Edges, opening: boolean) {
  return Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const t = i / SAMPLES;
    const lead = easeOut(t / 0.6);
    const trail = easeOut((t - 0.15) / 0.85);
    const start = opening ? lead : trail;
    const end = opening ? trail : lead;
    const mix = (key: keyof Edges, p: number) => from[key] + (to[key] - from[key]) * p;
    return {
      percent: t * 100,
      edges: {
        left: mix("left", start),
        top: mix("top", start),
        right: mix("right", end),
        bottom: mix("bottom", end),
      },
    };
  });
}

const mixRadius = (from: number[], to: number[], p: number) =>
  from.map((radius, i) => `${radius + (to[i] - radius) * p}px`).join(" ");

const boxCss = (left: number, top: number, width: number, height: number) =>
  `transform: translate(${left}px, ${top}px); width: ${width}px; height: ${height}px;`;

function coverCss(before: Cover, after: Cover, opening: boolean) {
  const steps = frames(before.frame, after.frame, opening).map(({ percent, edges }) => ({
    percent,
    edges,
    image: layoutImage(edges, after),
  }));
  const box = steps.map(
    ({ percent, edges, image }) =>
      `${percent}% { ${boxCss(edges.left - image.left, edges.top - image.top, image.width, image.height)} }`,
  );
  const clip = steps.map(
    ({ percent, image }) =>
      `${percent}% { clip-path: inset(${image.top}px ${image.right}px ${image.bottom}px ${image.left}px round ${mixRadius(before.radius, after.radius, percent / 100)}); }`,
  );
  return `@keyframes note-cover-box { ${box.join(" ")} }
@keyframes note-cover-clip { ${clip.join(" ")} }
::view-transition-group(note-cover) { animation: note-cover-box ${DURATION}ms linear both; }
::view-transition-image-pair(note-cover) { animation: note-cover-clip ${DURATION}ms linear both; }`;
}

async function morph(from: string, to: string, update: () => void) {
  const visible = visibleBlocks(blocksOf(from));
  if (visible.length === 0 || !document.startViewTransition) {
    update();
    return;
  }
  const opening = to === PAGE;
  const main = document.querySelector("main");
  const coverBefore = readCover(from);

  // note: nama dipasang lewat stylesheet, bukan style inline, karena ProseMirror menganggap perubahan atribut di DOM-nya sebagai editan
  const style = document.createElement("style");
  const add = (css: string) => style.append(`${css}\n`);
  // note: kotak yang berubah tinggi mendorong teks di bawahnya, jadi semua blok harus seirama supaya tidak saling menimpa
  const hasBox = visible.some(({ boxParts }) => boxParts);
  visible.forEach(({ index, boxParts }, order) => {
    const block = `:is(${MODAL}, ${PAGE}) .ProseMirror > :nth-child(${index + 1})`;
    const delay = hasBox ? 0 : (opening ? order : visible.length - 1 - order) * BLOCK_STAGGER;
    const timing = hasBox
      ? `animation-duration: ${BOX_DURATION}ms; animation-timing-function: cubic-bezier(0.33, 1, 0.68, 1);`
      : `animation-duration: ${BLOCK_DURATION}ms;`;
    for (const { selector, suffix, type } of boxParts ?? TEXT_PARTS) {
      const name = `note-block-${index}${suffix}`;
      add(`${block}${selector} { view-transition-name: ${name}; view-transition-class: ${type}; }
::view-transition-group(${name}) { ${timing} animation-delay: ${delay}ms; }`);
    }
  });
  if (coverBefore) add(coverCaptureCss(from, coverBefore));
  document.head.append(style);

  if (opening) listScroll = main?.scrollTop ?? 0;

  const transition = document.startViewTransition(async () => {
    update();
    await waitForBlocks(to);

    const modal = document.querySelector<HTMLElement>(MODAL);
    const backdrop = document.querySelector<HTMLElement>("[data-note-backdrop]");
    // note: animasi masuk bawaan modal mulai dari transparan dan akan bertumpuk dengan transisi ini
    modal?.style.setProperty("animation", "none");
    backdrop?.style.setProperty("animation", "none");

    await imagesReady(to, visible[visible.length - 1].index);

    if (!opening && main) main.scrollTop = listScroll;
    const scroller = opening ? main : backdrop;
    const anchor = blocksOf(to)[visible[0].index];
    if (scroller && anchor) {
      scroller.scrollTop += anchor.getBoundingClientRect().top - visible[0].top;
    }

    if (!coverBefore) return;
    const coverAfter = readCover(to);
    if (!coverAfter) return;
    add(coverCaptureCss(to, coverAfter));
    add(coverCss(coverBefore, coverAfter, opening));
  });
  await transition.finished.catch(() => {});
  style.remove();
}

export const morphToNotePage = (update: () => void) => morph(MODAL, PAGE, update);
export const morphToNoteModal = (update: () => void) => morph(PAGE, MODAL, update);
