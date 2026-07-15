using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class DBv1 : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "rooms",
                columns: table => new
                {
                    ID = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    Name = table.Column<string>(type: "TEXT", nullable: false),
                    NumberOfPCs = table.Column<int>(type: "INTEGER", nullable: false),
                    NumberOfConsoles = table.Column<int>(type: "INTEGER", nullable: false),
                    FreePCs = table.Column<int>(type: "INTEGER", nullable: false),
                    FreeConsoles = table.Column<int>(type: "INTEGER", nullable: false),
                    Availability = table.Column<int>(type: "INTEGER", nullable: false),
                    PricePerHour = table.Column<float>(type: "REAL", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_rooms", x => x.ID);
                });

            migrationBuilder.CreateTable(
                name: "users",
                columns: table => new
                {
                    ID = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    Name = table.Column<string>(type: "TEXT", nullable: false),
                    Password = table.Column<string>(type: "TEXT", nullable: false),
                    Role = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_users", x => x.ID);
                });

            migrationBuilder.CreateTable(
                name: "devices",
                columns: table => new
                {
                    ID = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    TypeOfDevice = table.Column<int>(type: "INTEGER", nullable: false),
                    CPU = table.Column<string>(type: "TEXT", nullable: false),
                    GPU = table.Column<string>(type: "TEXT", nullable: true),
                    RAM = table.Column<string>(type: "TEXT", nullable: false),
                    Storage = table.Column<string>(type: "TEXT", nullable: false),
                    Availability = table.Column<int>(type: "INTEGER", nullable: false),
                    PricePerHour = table.Column<float>(type: "REAL", nullable: false),
                    RoomID = table.Column<int>(type: "INTEGER", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_devices", x => x.ID);
                    table.ForeignKey(
                        name: "FK_devices_rooms_RoomID",
                        column: x => x.RoomID,
                        principalTable: "rooms",
                        principalColumn: "ID");
                });

            migrationBuilder.CreateTable(
                name: "sessions",
                columns: table => new
                {
                    ID = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    TimeReservation = table.Column<DateTime>(type: "TEXT", nullable: false),
                    TimeReserved = table.Column<float>(type: "REAL", nullable: false),
                    Price = table.Column<float>(type: "REAL", nullable: false),
                    RoomReservedID = table.Column<int>(type: "INTEGER", nullable: true),
                    DeviceReservedID = table.Column<int>(type: "INTEGER", nullable: true),
                    UserReservedByID = table.Column<int>(type: "INTEGER", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_sessions", x => x.ID);
                    table.ForeignKey(
                        name: "FK_sessions_devices_DeviceReservedID",
                        column: x => x.DeviceReservedID,
                        principalTable: "devices",
                        principalColumn: "ID");
                    table.ForeignKey(
                        name: "FK_sessions_rooms_RoomReservedID",
                        column: x => x.RoomReservedID,
                        principalTable: "rooms",
                        principalColumn: "ID");
                    table.ForeignKey(
                        name: "FK_sessions_users_UserReservedByID",
                        column: x => x.UserReservedByID,
                        principalTable: "users",
                        principalColumn: "ID");
                });

            migrationBuilder.CreateIndex(
                name: "IX_devices_RoomID",
                table: "devices",
                column: "RoomID");

            migrationBuilder.CreateIndex(
                name: "IX_sessions_DeviceReservedID",
                table: "sessions",
                column: "DeviceReservedID");

            migrationBuilder.CreateIndex(
                name: "IX_sessions_RoomReservedID",
                table: "sessions",
                column: "RoomReservedID");

            migrationBuilder.CreateIndex(
                name: "IX_sessions_UserReservedByID",
                table: "sessions",
                column: "UserReservedByID");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "sessions");

            migrationBuilder.DropTable(
                name: "devices");

            migrationBuilder.DropTable(
                name: "users");

            migrationBuilder.DropTable(
                name: "rooms");
        }
    }
}
