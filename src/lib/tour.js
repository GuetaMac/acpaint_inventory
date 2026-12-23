import { nextTick } from "vue";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";

// piliin ang nakikitang element (magkaiba ang menu sa phone at desktop)
const visible = (name) => () =>
  [...document.querySelectorAll(`[data-tour="${name}"]`)].find(
    (el) => el.getClientRects().length,
  );

const step = (tab, name, title, description) => ({
  tab,
  element: visible(name),
  popover: { title, description },
});

export function startTour(tab) {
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
    step(
      "products",
      "search",
      "Mag-record ng benta",
      "Pindutin ang isang product, piliin ang May bumili o May dumating, ilagay ang bilang, tapos i-save.",
    ),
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
    if (index < 0) return;
    if (index >= steps.length) return tour.destroy();
    tab.value = steps[index].tab;
    await nextTick();
    tour.moveTo(index);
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
    onNextClick: () => go(tour.getActiveIndex() + 1),
    onPrevClick: () => go(tour.getActiveIndex() - 1),
  });

  tab.value = steps[0].tab;
  nextTick(() => tour.drive());
  return tour;
}
