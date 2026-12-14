"use client";

import { useState } from "react";
import { Box, Button, Flex, Heading, HStack, Text, chakra } from "@chakra-ui/react";
import { Icon } from "@iconify/react";
import { BolsasList } from "@/components/banco-sangue/BolsasList";
import { PedidosList } from "@/components/banco-sangue/PedidosList";
import { HemocomponenteFormModal } from "@/components/banco-sangue/HemocomponenteFormModal";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Can } from "@/components/Can";

export default function BancoSanguePage() {
  const [activeTab, setActiveTab] = useState<"bolsas" | "pedidos">("bolsas");
  const [isHemocomponenteModalOpen, setIsHemocomponenteModalOpen] =
    useState(false);

  const swissBorder = "border.subtle";
  const swissBorderStrong = "border.strong";
  const swissSurface = "bg.surface";
  const swissSubtle = "bg.subtle";
  const swissFgPrimary = "fg.primary";
  const swissFgMuted = "fg.muted";
  const swissAccent = { base: "brand.600", _dark: "brand.400" };

  return (
    <ProtectedRoute permission="banco_sangue:pagina">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        bg={swissSurface}
        color={swissFgPrimary}
        borderWidth="1px"
        borderColor={swissBorder}
        rounded="md"
        overflow="hidden"
        style={{ fontFamily: "var(--font-public-sans), system-ui, sans-serif" }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={{ base: 4, md: 5 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          direction={{ base: "column", lg: "row" }}
          justify="space-between"
          align={{ base: "flex-start", lg: "flex-end" }}
          gap={4}
          flexShrink={0}
        >
          <Box>
            <Text
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              HEMOTERAPIA • MEDDOCS
            </Text>
            <Heading
              as="h1"
              fontSize={{ base: "2xl", md: "3xl" }}
              fontWeight="700"
              letterSpacing="-0.03em"
              lineHeight="1.1"
              color={swissFgPrimary}
              style={{ fontFamily: "var(--font-libre-bodoni), Georgia, serif" }}
            >
              Banco de Sangue
            </Heading>
          </Box>

          <HStack gap={2} flexWrap="wrap">
            <Can permission="banco_sangue:hemocomponente:pagina">
              <Button
                type="button"
                size="sm"
                h="36px"
                px={3.5}
                rounded="sm"
                bg="transparent"
                color={swissFgPrimary}
                borderWidth="1px"
                borderColor={swissBorder}
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
                onClick={() => setIsHemocomponenteModalOpen(true)}
              >
                <Box color={{ base: "rose.600", _dark: "rose.400" }} display="inline-flex">
                  <Icon icon="healthicons:blood-cells" width={16} height={16} />
                </Box>
                Configurar Hemocomponentes
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* Navegação de Abas Editorial */}
        <Flex
          px={{ base: 5, md: 7 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSurface}
          gap={6}
          flexShrink={0}
        >
          <chakra.button
            type="button"
            onClick={() => setActiveTab("bolsas")}
            py={3}
            position="relative"
            display="inline-flex"
            alignItems="center"
            gap={2}
            fontSize="xs"
            fontWeight="700"
            letterSpacing="0.06em"
            textTransform="uppercase"
            color={activeTab === "bolsas" ? swissAccent : swissFgMuted}
            bg="transparent"
            border="none"
            cursor="pointer"
            _hover={{ color: activeTab === "bolsas" ? swissAccent : swissFgPrimary }}
          >
            <Icon icon="lucide:droplet" width={14} height={14} />
            Estoque de Bolsas
            {activeTab === "bolsas" && (
              <Box position="absolute" bottom={0} left={0} right={0} h="2.5px" bg={swissAccent} />
            )}
          </chakra.button>

          <chakra.button
            type="button"
            onClick={() => setActiveTab("pedidos")}
            py={3}
            position="relative"
            display="inline-flex"
            alignItems="center"
            gap={2}
            fontSize="xs"
            fontWeight="700"
            letterSpacing="0.06em"
            textTransform="uppercase"
            color={activeTab === "pedidos" ? swissAccent : swissFgMuted}
            bg="transparent"
            border="none"
            cursor="pointer"
            _hover={{ color: activeTab === "pedidos" ? swissAccent : swissFgPrimary }}
          >
            <Icon icon="lucide:clipboard-list" width={14} height={14} />
            Pedidos de Sangue
            {activeTab === "pedidos" && (
              <Box position="absolute" bottom={0} left={0} right={0} h="2.5px" bg={swissAccent} />
            )}
          </chakra.button>
        </Flex>

        {/* Conteúdo da Aba */}
        <Flex direction="column" flex={1} minH={0}>
          {activeTab === "bolsas" ? <BolsasList /> : <PedidosList />}
        </Flex>
      </Flex>

      <HemocomponenteFormModal
        isOpen={isHemocomponenteModalOpen}
        onClose={() => setIsHemocomponenteModalOpen(false)}
        onSuccess={() => {}}
      />
    </ProtectedRoute>
  );
}
