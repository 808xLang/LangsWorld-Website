import { Box, Text } from "@chakra-ui/react";

type ProjectCardProps = {
  title: string;
  image: string;
  route: string;
};

export default function ProjectCard({
  title,
  image,
  route,
}: ProjectCardProps) {
    return(
<Box>
        <Text>{title}</Text>
    </Box>
  // JSX goes here
    )
    
}