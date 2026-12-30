import BialystokIcon from "@/components/icons/cities/BialystokIcon";
import BydgoszczIcon from "@/components/icons/cities/BydgoszczIcon";
import GdanskIcon from "@/components/icons/cities/GdanskIcon";
import KatowiceIcon from "@/components/icons/cities/KatowiceIcon";
import KrakowIcon from "@/components/icons/cities/KrakowIcon";
import LodzIcon from "@/components/icons/cities/LodzIcon";
import LublinIcon from "@/components/icons/cities/LublinIcon";
import PoznanIcon from "@/components/icons/cities/PoznanIcon";
import SzczecinIcon from "@/components/icons/cities/SzczecinIcon";
import WarszawaIcon from "@/components/icons/cities/WarszawaIcon";
import WroclawIcon from "@/components/icons/cities/WroclawIcon";

const cityIcons = new Map([
  ["Białystok", BialystokIcon],
  ["Bydgoszcz", BydgoszczIcon],
  ["Gdańsk", GdanskIcon],
  ["Katowice", KatowiceIcon],
  ["Krakow", KrakowIcon],
  ["Kraków", KrakowIcon],
  ["Lublin", LublinIcon],
  ["Łódź", LodzIcon],
  ["Poznań", PoznanIcon],
  ["Szczecin", SzczecinIcon],
  ["Warszawa", WarszawaIcon],
  ["Wroclaw", WroclawIcon],
  ["Wrocław", WroclawIcon],
]);

export function cityOptions(cities: { name: string }[]) {
  return cities
    .map(({ name }) => ({ name, Icon: cityIcons.get(name) }))
    .sort((a, b) => Number(!!b.Icon) - Number(!!a.Icon) || a.name.localeCompare(b.name, "pl"));
}
