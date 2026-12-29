import { requireNasabah } from "@/lib/dal";
import { PageHeader, Card } from "@/components/ui";
import { ProfileForm, PasswordForm } from "./forms";

export const metadata = { title: "Profil" };

export default async function PortalProfilPage() {
  const { user, profile } = await requireNasabah("profil");

  return (
    <div className="space-y-4">
      <PageHeader title="Profil & Pengaturan" />

      {!profile ? (
        <Card>
          <p className="text-sm text-neutral-500">
            Profil penabung belum dibuat oleh Admin (nomor rekening tabungan). Hubungi petugas.
          </p>
        </Card>
      ) : (
        <ProfileForm
          name={user.name}
          address={profile.address}
          kecamatan={profile.kecamatan}
          bankName={profile.bankName}
          bankAccountNo={profile.bankAccountNo}
          defaultMethod={profile.defaultMethod}
        />
      )}

      <PasswordForm />
    </div>
  );
}

