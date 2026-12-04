export async function getServerSideProps() {
  return { redirect: { destination: '/builders/states/arizona', permanent: true } };
}

export default function LegacyStatePage() {
  return null;
}
