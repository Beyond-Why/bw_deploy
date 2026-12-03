"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { onSidePanelMount, openSidePanel } from "./SidePanel";
import styles from "./PanelNavButton.module.css";

/** Phones, exploration pages only: a compass in the navbar that opens the
 *  side panel's sheet on Explore. */
export function PanelNavButton() {
  const [show, setShow] = useState(false);
  useEffect(() => onSidePanelMount(setShow), []);
  if (!show) return null;
  return (
    <button type="button" className={styles.btn} aria-label="Explore" aria-controls="side-panel" onClick={() => openSidePanel("explore")} data-panel-compass>
      <Icon name="nav-explore" size={20} />
    </button>
  );
}
