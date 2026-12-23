import { nextTick } from "vue";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";

// piliin ang nakikitang element (magkaiba ang menu sa phone at desktop)
const visible = (name) => () =>
  [...document.querySelectorAll(`[data-tour="${name}"]`)].find(
    (el) => el.getClientRects().length,
  );

// extra: modal = buksan ang product, click = pindutin muna bago ituro
const step = (tab, name, title, description, extra = {}) => ({
  tab,
  ...extra,
  element: visible(name),
  popover: { title, description },
});

const inModal = (name, title, description, click) =>
  step("products", name, title, description, { modal: true, click });

const recordSteps = [
  inModal(
    "choose-sale",
    "Kapag may bumili",
    "Pindutin ang product, tapos piliin ang May bumili.",
    "choose-sale",
  ),
  inModal(
    "qty",
    "Ilan ang binili",
    "Ilagay ang bilang gamit ang + at −, o ang mga mabilis na button.",
  ),
  inModal(
    "preview",
    "Tingnan muna",
    "Makikita ang natira ngayon at magiging natira pagkatapos ng benta.",
  ),
  inModal(
    "save",
    "I-save ang benta",
    "Pindutin ito para ma-record. Hindi ito mase-save habang nasa tutorial.",
  ),
  inModal(
    "choose-in",
    "Kapag may dumating na stock",
    "Piliin ang May dumating para magdagdag ng stock.",
    "choose-in",
  ),
  inModal("qty", "Ilan ang dumating", "Ilagay kung ilang piraso ang dumating."),
  inModal(
    "save",
    "I-save ang dumating",
    "Pagkapindot, madadagdag ito sa stock.",
  ),
  inModal(
    "more",
    "Nagkamali o may nagsauli",
    "Dito ang pagsauli at pagtama ng bilang.",
    "view-stock",
  ),
  inModal(
    "delete",
    "Mag-delete ng product",
    "Nasa Detalye tab ito. Magtatanong muna bago mag-delete, at mananatili ang history. Puwede ring i-edit dito ang presyo at iba pang detalye.",
    "view-details",
  ),
];

const noProduct = [
  step(
    "products",
    "add",
    "Benta at dagdag na stock",
    "Magdagdag muna ng product. Pindutin ito pagkatapos para mag-record ng May bumili o May dumating.",
  ),
];

export function startTour(tab, selected, products) {
  // mas maganda ang halimbawa kung may stock pa
  const product = products.find((p) => p.stock > 0) || products[0];
  let moving = false;
  const steps = [
    step(
      "home",
      "tab-home",
      "Home",
      "Dito makikita ang halaga ng paninda, benta, tubo, at mga paubos.",
    ),
    step(
      "products",
      "tab-products",
      "Product",
      "Nandito ang lahat ng pintura mo.",
    ),
    step(
      "products",
      "search",
      "Maghanap",
      "I-type ang kulay o code para mahanap agad.",
    ),
    step(
      "products",
      "add",
      "Magdagdag",
      "Pindutin ito kapag may bagong product.",
    ),
    ...(product ? recordSteps : noProduct),
    step(
      "history",
      "tab-history",
      "History",
      "Lahat ng galaw ng stock. May Undo kapag nagkamali.",
    ),
    step("report", "tab-report", "Report", "Benta kada linggo, buwan, o taon."),
    step("home", "help", "Tutorial", "Pindutin ito kung gusto mong ulitin."),
  ];

  const go = async (index) => {
    if (moving || index < 0) return;
    if (index >= steps.length) return tour.destroy();
    moving = true;
    const next = steps[index];
    tab.value = next.tab;
    const opening = next.modal && !selected.value;
    selected.value = next.modal ? product : null;
    await nextTick();
    // hintayin matapos ang animation ng form
    if (opening) await new Promise((done) => setTimeout(done, 350));
    if (next.click) visible(next.click)()?.click();
    await nextTick();
    moving = false;
    if (tour.isActive()) tour.moveTo(index);
  };

  const tour = driver({
    showProgress: true,
    progressText: "{{current}} ng {{total}}",
    nextBtnText: "Susunod",
    prevBtnText: "Balik",
    doneBtnText: "Tapos na",
    allowKeyboardControl: false,
    disableActiveInteraction: true,
    steps,
    onDestroyed: () => (selected.value = null),
    onNextClick: () => go(tour.getActiveIndex() + 1),
    onPrevClick: () => go(tour.getActiveIndex() - 1),
  });

  tab.value = steps[0].tab;
  nextTick(() => tour.drive());
  return tour;
}
