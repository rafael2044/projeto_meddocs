"use client";

import { useState } from "react";
import { Box, Button, Flex, Heading, HStack, Text } from "@chakra-ui/react";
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

  return (
    <ProtectedRoute permission="banco_sangue:pagina">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        gap={4}
        color="fg.primary"
      >
        {/* CARD SUPERIOR: CABEÇALHO + TABS */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: "column", sm: "row" }}
            align={{ sm: "center" }}
            justify="space-between"
            gap={4}
          >
            <Flex align={{ base: "flex-start", sm: "center" }} gap={3.5}>
              <Flex
                w={12}
                h={12}
                rounded="2xl"
                bg={{ base: "blue.100", _dark: "rgba(30, 58, 138, 0.3)" }}
                align="center"
                justify="center"
                color={{ base: "blue.600", _dark: "blue.400" }}
                flexShrink={0}
              >
                <Icon
                  icon="healthicons:blood-bag-24px"
                  width={24}
                  height={24}
                />
              </Flex>
              <Box>
                <Heading
                  as="h1"
                  fontSize="xl"
                  fontWeight="bold"
                  letterSpacing="tight"
                  color="fg.primary"
                >
                  Banco de Sangue
                </Heading>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Gestão de hemocomponentes, estoque de bolsas e pedidos
                  transfusionais
                </Text>
              </Box>
            </Flex>

            <Can permission="banco_sangue:hemocomponente:pagina">
              <Button
                type="button"
                onClick={() => setIsHemocomponenteModalOpen(true)}
                variant="outline"
                size="sm"
                px={3.5}
                py={2.5}
                h="auto"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                bg={{ base: "slate.50", _dark: "rgba(30, 41, 59, 0.7)" }}
                color={{ base: "slate.700", _dark: "slate.200" }}
                borderColor="border.subtle"
                _hover={{ bg: { base: "slate.100", _dark: "slate.800" } }}
                alignSelf={{ base: "flex-start", sm: "auto" }}
                gap={2}
              >
                <Box color="red.500" display="inline-flex">
                  <Icon
                    icon="healthicons:blood-cells"
                    width={20}
                    height={20}
                  />
                </Box>
                Configurar Hemocomponentes
              </Button>
            </Can>
          </Flex>

          <HStack
            mt={4}
            pt={3}
            borderTopWidth="1px"
            borderColor="border.subtle"
            flexWrap="wrap"
            gap={2}
          >
            <Button
              type="button"
              onClick={() => setActiveTab("bolsas")}
              size="sm"
              px={4}
              py={2}
              h="auto"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              gap={2}
              variant={activeTab === "bolsas" ? "solid" : "ghost"}
              colorPalette={activeTab === "bolsas" ? "blue" : "slate"}
              bg={activeTab === "bolsas" ? "blue.600" : "transparent"}
              color={activeTab === "bolsas" ? "white" : "fg.secondary"}
              _hover={
                activeTab === "bolsas"
                  ? { bg: "blue.700" }
                  : {
                      bg: { base: "slate.100", _dark: "rgba(30, 41, 59, 0.7)" },
                      color: "fg.primary",
                    }
              }
            >
              <Icon icon="lucide:droplet" width={16} height={16} />
              Estoque de Bolsas
            </Button>
            <Button
              type="button"
              onClick={() => setActiveTab("pedidos")}
              size="sm"
              px={4}
              py={2}
              h="auto"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              gap={2}
              variant={activeTab === "pedidos" ? "solid" : "ghost"}
              colorPalette={activeTab === "pedidos" ? "blue" : "slate"}
              bg={activeTab === "pedidos" ? "blue.600" : "transparent"}
              color={activeTab === "pedidos" ? "white" : "fg.secondary"}
              _hover={
                activeTab === "pedidos"
                  ? { bg: "blue.700" }
                  : {
                      bg: { base: "slate.100", _dark: "rgba(30, 41, 59, 0.7)" },
                      color: "fg.primary",
                    }
              }
            >
              <Icon icon="lucide:clipboard-list" width={16} height={16} />
              Pedidos de Sangue
            </Button>
          </HStack>
        </Box>

        {/* CONTEÚDO */}
        <Flex direction="column" flex={1} minH={0}>
          {activeTab === "bolsas" ? <BolsasList /> : <PedidosList />}
        </Flex>
      </Flex>

      <HemocomponenteFormModal
        isOpen={isHemocomponenteModalOpen}
        onClose={() => setIsHemocomponenteModalOpen(false)}
        onSuccess={() => {}} // Pode adicionar refresh de dados aqui se necessário
      />
    </ProtectedRoute>
  );
}
