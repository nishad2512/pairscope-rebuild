export function AccountStatus({ blocked }: { blocked: boolean }) {
    return (
        <span className="account-status" data-blocked={blocked}>
            {blocked ? "Blocked" : "Active"}
        </span>
    );
}
