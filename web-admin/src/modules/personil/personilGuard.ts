// [Oultra29] Guard kapabilitas peran Android Personil Damkar
export type PeranPersonil = "KETUA_TIM" | "ANGGOTA";

export interface KapabilitasPersonil {
  peran: PeranPersonil;
  bolehLihatBA: boolean;
  bolehTerbitkanBA: boolean;
  bolehUbahStatusTugas: boolean;
}

export function resolveKapabilitasPersonil(peran: PeranPersonil): KapabilitasPersonil {
  if (peran === "KETUA_TIM") {
    return {
      peran,
      bolehLihatBA: true,
      bolehTerbitkanBA: true,
      bolehUbahStatusTugas: true,
    };
  }
  return {
    peran,
    bolehLihatBA: false,
    bolehTerbitkanBA: false,
    bolehUbahStatusTugas: true,
  };
}
