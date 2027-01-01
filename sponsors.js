/*
  SPONSORS & AFFILIATES: edit this file only.
  Two lists below: SPONSORS and AFFILIATES. Each entry becomes a card in
  "As Heard on the Kyle Seraphin Show". Order here = order on the page.

    name     : company name
    blurb    : one or two short lines
    code     : promo code, or "" if the link itself carries the discount
    url      : the exact link to use
    event      : GoatCounter click name for that outbound link (kebab-case)
    eventTitle : name shown on the click (optional; defaults to name)
    logo     : path to logo in assets/sponsors/ ("" = text monogram tile)
    hero     : optional product/hero image shown behind the logo
    heroFit  : "cover" (default) or "contain" for product shots on a plain backdrop
    heroPos  : optional CSS object-position (e.g. "center 40%")
    monogram : letters shown when there's no logo (e.g. "UT")
    tile     : "dark" (default) or "light" (white tile behind dark logos)
    wide     : true for wide wordmark logos
    cta      : button text (optional, default "Shop now")

  Last updated: Jan 2027 (also change SPONSORS_UPDATED below)
*/
window.SPONSORS_UPDATED = "Jan 2027";

window.SPONSORS = [
  { name: "Patriot Protect", code: "KYLE", url: "https://patriot-protect.com/KYLE",
    event: "patriot-protect",
    blurb: "15% off all annual services. Protect yourself from scams and identity theft.",
    logo: "assets/sponsors/patriot-protect.webp" },
  { name: "SLNT", code: "", url: "https://slnt.com/KYLE",
    event: "slnt",
    blurb: "Save 15%. Check out the Concealed Carry Sling Bag or E3 Faraday Backpack.",
    logo: "assets/sponsors/slnt.webp", wide: true,
    hero: "assets/sponsors/slnt-hero.webp" },
  { name: "CovePure", code: "", url: "https://covepure.com/kyle",
    event: "covepure",
    blurb: "Save on their no-plumbing countertop water filtration units.",
    logo: "assets/sponsors/covepure.svg", tall: true,
    hero: "assets/sponsors/covepure-hero.webp", heroPos: "center 42%" },
  { name: "UnderTac", code: "KYLE20", url: "https://undertac.com/",
    event: "undertac",
    blurb: "20% off sitewide. Check out the Infantry Boxer Brief.",
    logo: "assets/sponsors/undertac.webp", wide: true,
    hero: "assets/sponsors/undertac-hero.webp", heroPos: "70% center" },

  // PLACEHOLDER: My Patriot Supply. Link and promo code TBD. Do not render until those are filled in.
  // { name: "My Patriot Supply", code: "", url: "",
  //   event: "my-patriot-supply",
  //   blurb: "",
  //   logo: "" }
];

window.AFFILIATES = [
  { name: "SecureIt Gun Storage", code: "", url: "https://www.secureitgunstorage.com/?utm_source=Partner&utm_medium=Referral&utm_campaign=Kyle_Seraphin",
    event: "secureit", eventTitle: "SecureIt",
    blurb: "I've used the Agile gun safe systems for over 6 years and 5 different home moves.",
    logo: "assets/sponsors/secureit.svg", wide: true,
    hero: "assets/sponsors/secureit-hero.webp" },
  { name: "Shield Arms", code: "KYLE", url: "https://shieldarms.com/",
    event: "shield-arms",
    blurb: "Save 10% on high-capacity flush-fit Glock mags, folding AR-15 lowers, and Montana-built rifles and pistol-caliber carbines.",
    logo: "assets/sponsors/shield-arms.webp", wide: true,
    hero: "assets/sponsors/shield-arms-hero.webp" },
  { name: "Replicator USA | Advanced Suppressors", code: "KYLE", url: "https://www.replicatorusa.com/?promo=kyle",
    event: "replicator-usa", eventTitle: "Replicator USA",
    blurb: "Save 10%. I'm running the Ventus K on my favorite Geissele AR-15 and the ACER on a premium .22 LR rifle.",
    logo: "assets/sponsors/replicator-usa.svg", wide: true,
    hero: "assets/sponsors/replicator-hero.webp", heroPos: "center 45%" },
  { name: "MattHat Jerky", code: "", url: "https://matthatjerky.com/Kyle",
    event: "matthatjerky", eventTitle: "MattHatJerky",
    blurb: "The Seraphin house's favorite beef jerky. Try Roasted Garlic and Black Truffle.",
    logo: "assets/sponsors/matthat-jerky.webp", wide: true,
    hero: "assets/sponsors/matthat-hero.webp" },
  { name: "GPNVGs", code: "", url: "https://wp.gpnvgs.com/?ref=26",
    event: "gpnvgs",
    blurb: "Night vision, thermal optics, and tactical gear. Lifetime warranty, price matching, and free shipping.",
    logo: "assets/sponsors/gpnvgs.webp",
    hero: "assets/sponsors/gpnvgs-hero.webp", heroPos: "70% center" }
];
