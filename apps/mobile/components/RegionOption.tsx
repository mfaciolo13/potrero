import { Pressable } from "react-native";

import { Card, Text } from "@/ui";

export type RegionOptionProps = { name: string; selected: boolean; onSelect: () => void };

export const RegionOption = ({ name, selected, onSelect }: RegionOptionProps) => (
  <Pressable accessibilityRole="radio" accessibilityState={{ selected }} onPress={onSelect}>
    <Card variant={selected ? "active" : "default"}>
      <Text variant="title">{name}</Text>
    </Card>
  </Pressable>
);
