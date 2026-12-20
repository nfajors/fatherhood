/**
 * Make someone an admin (or set another role): npm run admin:grant -- someone@example.com [admin|creator|user]
 *
 * The person signs up on the site first; this changes the role of that existing account.
 */
import { isRole, ROLES, setRoleByEmail } from "@/lib/account/roles";
import { getDb } from "@/lib/db";

const [email, role = "admin"] = process.argv.slice(2);

if (!email || !email.includes("@") || !isRole(role)) {
  console.error(`Usage: npm run admin:grant -- <email> [${ROLES.join("|")}]   (role defaults to admin)`);
  process.exit(2);
}

setRoleByEmail(getDb(), email, role)
  .then((result) => {
    if (!result.ok) {
      console.error(
        result.reason === "no_account"
          ? `No account uses ${email}. Sign up on the site with that address first, then run this again.`
          : `${email} is the only admin. Make someone else an admin before changing this account.`,
      );
      process.exit(1);
    }
    console.log(
      result.from === result.to
        ? `${result.name} <${result.email}> is already ${result.to}.`
        : `${result.name} <${result.email}>: ${result.from} → ${result.to}. Sign out and in again to see the change.`,
    );
    process.exit(0);
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
