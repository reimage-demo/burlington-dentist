import { convexAuth } from "@convex-dev/auth/server";
import { Password } from "@convex-dev/auth/providers/Password";
export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Password({
      profile(params) {
        const email = String(params.email ?? "")
          .trim()
          .toLowerCase();
        if (
          email !== process.env.STAFF_EMAIL ||
          (params.flow === "signUp" &&
            (!process.env.PROVISION_KEY ||
              params.provision !== process.env.PROVISION_KEY))
        ) {
          throw new Error("Invalid sign-in.");
        }
        return { email };
      },
    }),
  ],
});
