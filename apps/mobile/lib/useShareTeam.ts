import { Linking, Platform, Share } from "react-native";

import { shareMessage, teamLink, whatsappUrl } from "./teamLink";

export const useShareTeam = (name: string, inviteCode: string) => {
  const handleShare = async () => {
    const message = shareMessage(name, teamLink(inviteCode));
    if (Platform.OS === "web") {
      await Linking.openURL(whatsappUrl(message));
      return;
    }
    await Share.share({ message });
  };

  return { handleShare };
};
