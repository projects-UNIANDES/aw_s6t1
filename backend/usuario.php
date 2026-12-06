<?php

require_once "conexion.php";

class Usuario
{
    private $conexion;

    public $id;
    public $nombre;
    public $correo;
    public $password;

    public function __construct()
    {
        $db = new Conexion();
        $this->conexion = $db->conectar();
    }


    public function listar()
    {
        $sql = "SELECT id, nombre, correo, fecha_registro FROM usuarios ORDER BY id";
        $resultado = $this->conexion->query($sql);

        return array_map(fn($fila) => $this->tipar($fila), $resultado->fetch_all(MYSQLI_ASSOC));
    }


    public function existeCorreo()
    {
        $sql = "SELECT id FROM usuarios WHERE correo = ?";
        $stmt = $this->conexion->prepare($sql);
        $stmt->bind_param("s", $this->correo);
        $stmt->execute();

        return $stmt->get_result()->num_rows > 0;
    }


    public function registrar()
    {
        $hash = password_hash($this->password, PASSWORD_DEFAULT);
        $sql = "INSERT INTO usuarios (nombre, correo, password) VALUES (?, ?, ?)";
        $stmt = $this->conexion->prepare($sql);
        $stmt->bind_param("sss", $this->nombre, $this->correo, $hash);
        $stmt->execute();

        return $this->conexion->insert_id;
    }



    public function autenticar()
    {
        $sql = "SELECT id, nombre, correo, password, fecha_registro FROM usuarios WHERE correo = ?";
        $stmt = $this->conexion->prepare($sql);
        $stmt->bind_param("s", $this->correo);
        $stmt->execute();
        $fila = $stmt->get_result()->fetch_assoc();

        if (!$fila || !password_verify($this->password, $fila["password"])) {
            return null;
        }

        return $this->tipar($fila);
    }


    private function tipar(array $fila)
    {
        return [
            "id" => (int) $fila["id"],
            "nombre" => $fila["nombre"],
            "correo" => $fila["correo"],
            "fecha_registro" => $fila["fecha_registro"],
        ];
    }
}
