export async function getServerSideProps() {
  return { redirect: { destination: '/builders/states', permanent: true } };
}

export default function LegacyStatePage() {
  return null;
}
