import SeoHead from '../lib/seo-head';

export default function AboutPage() {
  return <>
    <SeoHead
      title="About Food Truck Builder Directory"
      description="Food Truck Builder Directory helps future food truck owners find and compare builders nationwide, and helps builders get found."
      path="/about"
    />
    <article className="legal-page">
      <h1>About Food Truck Builder Directory</h1>
      <p className="intro">Food Truck Builder Directory is a free place to find and compare the shops that build food trucks, trailers, and carts.</p>
      <p>If you are planning a mobile kitchen, it can be hard to know which builders exist, where they work, and what they actually build. This directory puts those shops in one list so you can search by state, build type, and service area, then open a listing and decide who to contact.</p>
      <p>The site is also for builders. A clear listing helps future owners find your shop. If your company is already listed, you can claim that free listing and keep the details, logo, and photos up to date.</p>

      <h2>Who runs the directory</h2>
      <p>Food Truck Builder Directory was started by Daniel Fletcher. He works in commercial truck sales and specializes in step vans, so he knows the vehicles that sit under a lot of food trucks. The directory grew out of that work: people looking at a truck or a conversion often still need a builder, and builders need a straightforward way to be found.</p>
      <p>The directory does not build trucks, sell equipment, or take a cut of a build. It is a listing site. You talk with builders directly, compare what they offer, and decide who is the right fit.</p>

      <h2>Who it is for</h2>
      <ul>
        <li>People planning a first food truck, trailer, or cart, or replacing a unit they already run.</li>
        <li>Builders who want owners to find their shop and see what they build.</li>
      </ul>
      <p>A free buyer’s guide is on the site if you want help comparing quotes and knowing what to get in writing. When you are ready to look at shops, start with the <a href="/">directory</a> or <a href="/builders/states">browse by state</a>.</p>
      <p>Questions about the site can go through the <a href="/contact">contact page</a>.</p>
    </article>
  </>;
}
