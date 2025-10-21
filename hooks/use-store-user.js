import { useUser } from "@clerk/nextjs";
import { useConvexAuth } from "convex/react";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";

export function useStoreUser() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { user } = useUser();
  // When this state is set we know the server
  // has stored the user.
  const [userId, setUserId] = useState(null);
  const storeUser = useMutation(api.users.store);
  const getCurrentUser = useQuery(
    api.users.getCurrentUser,
    // Only subscribe when authenticated; otherwise skip to avoid errors
    isAuthenticated ? {} : "skip"
  );
  // Call the `storeUser` mutation function to store
  // the current user in the `users` table and return the `Id` value.
  useEffect(() => {
    // If the user is not logged in don't do anything
    if (!isAuthenticated) {
      return;
    }
    // Store the user in the database.
    // Recall that `storeUser` gets the user information via the `auth`
    // object on the server. You don't need to pass anything manually here.
    async function createUser() {
      try {
        const id = await storeUser();
        setUserId(id);
        // Quick verification: log the stored user ID
        // eslint-disable-next-line no-console
        console.log("convex:user stored with ID ->", id);
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error("storeUser mutation failed:", err);
        throw err;
      }
    }
    createUser();
    return () => setUserId(null);
    // Make sure the effect reruns if the user logs in with
    // a different identity
  }, [isAuthenticated, storeUser, user?.id]);

  // Log when user data is successfully retrieved from Convex
  useEffect(() => {
    if (getCurrentUser) {
      // eslint-disable-next-line no-console
      console.log("convex:getCurrentUser ->", getCurrentUser);
    }
  }, [getCurrentUser]);

  // Combine the local state with the state from context
  return {
    isLoading: isLoading || (isAuthenticated && userId === null),
    isAuthenticated: isAuthenticated && userId !== null,
  };
}