// components/ThreeScene.tsx (Alternative version)
"use client";

import { ThreeSceneManager } from "@/lib/three/three-scene-manager";
import { useEffect, useRef } from "react";

const ThreeScene = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneManagerRef = useRef<ThreeSceneManager | null>(null);
  const animationFrameRef = useRef<number>(0);

  useEffect(() => {
    if (!containerRef.current) return;

    // Initialize scene manager
    sceneManagerRef.current = new ThreeSceneManager(containerRef.current);

    // Animation loop
    const animate = () => {
      if (sceneManagerRef.current) {
        sceneManagerRef.current.animate();
      }
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    // Handle resize
    const handleResize = () => {
      sceneManagerRef.current?.onWindowResize();
    };

    window.addEventListener("resize", handleResize);

    // Cleanup
    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameRef.current);
      sceneManagerRef.current?.dispose();
      sceneManagerRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: "100vh",
        cursor: "grab",
      }}
    />
  );
};

export default ThreeScene;
