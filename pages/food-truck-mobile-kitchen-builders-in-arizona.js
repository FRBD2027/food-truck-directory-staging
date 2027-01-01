export async function getServerSideProps() {
  return { redirect: { destination: '/builders/states/colorado', permanent: true } };
}

export default function LegacyStatePage() {
  return null;
}
