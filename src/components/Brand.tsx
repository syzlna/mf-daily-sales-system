import logo from "@/assets/mf-current-logo.jpeg.asset.json";

export function CompanyLogo({ large = false }: { large?: boolean }) {
  return <img src={logo.url} alt="Marvellous Frontier official logo" className={large ? "mx-auto mb-6 h-16 w-16 rounded-md object-contain" : "h-10 w-10 shrink-0 rounded-md object-contain"} />;
}