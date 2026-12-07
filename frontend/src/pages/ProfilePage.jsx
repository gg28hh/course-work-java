import useUser from '../hooks/useUser';
import UserSelector from '../components/layout/UserSelector';

export default function ProfilePage() {
  const { selectedUserId } = useUser();

  return (
    <section className="content-page page-gutter">
      <div className="profile-page">
        <p className="eyebrow">Demo profile</p>
        <h1>Choose a store user.</h1>
        <p>
          User selection is a coursework convenience for linking cart and order
          requests. It is not authentication; this backend does not verify
          identity or protect user data.
        </p>
        <UserSelector id="profile-demo-user" />
        <p className="profile-page__selection" role="status">
          {selectedUserId
            ? `Selected user ID: ${selectedUserId}`
            : 'No user selected.'}
        </p>
      </div>
    </section>
  );
}
